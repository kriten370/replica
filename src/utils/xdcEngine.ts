import { BoardPreset, PortConstraintRow, PeripheralPin } from "../types/boards";

/**
 * Extracts all top-level scalar and bus-expanded ports from Verilog/SystemVerilog source.
 */
export function extractVerilogPorts(verilogSource: string): PortConstraintRow[] {
  // Strip single-line and multi-line comments
  const cleaned = verilogSource
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  const rows: PortConstraintRow[] = [];
  const portRegex =
    /\b(input|output|inout)\b\s+(?:wire|reg|logic\s+)?(?:signed\s+)?(?:\[\s*(\d+)\s*:\s*(\d+)\s*\]\s+)?([a-zA-Z_][a-zA-Z0-9_$,\s]*?)(?=[;)\n]|,\s*(?:input|output|inout))/g;

  let match: RegExpExecArray | null;
  while ((match = portRegex.exec(cleaned)) !== null) {
    const direction = match[1] as "input" | "output" | "inout";
    const msb = match[2] !== undefined ? parseInt(match[2], 10) : null;
    const lsb = match[3] !== undefined ? parseInt(match[3], 10) : null;
    const rawNames = match[4]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const name of rawNames) {
      const cleanName = name.split("=")[0].trim();
      if (!cleanName) continue;

      if (msb !== null && lsb !== null) {
        const start = Math.min(msb, lsb);
        const end = Math.max(msb, lsb);
        for (let i = start; i <= end; i++) {
          rows.push({
            portName: `${cleanName}[${i}]`,
            direction,
            packagePin: "",
            iostandard: "LVCMOS33",
          });
        }
      } else {
        const isClk = /^(clk|clock|sys_clk|clk100mhz|sysclk)$/i.test(cleanName);
        rows.push({
          portName: cleanName,
          direction,
          packagePin: "",
          iostandard: "LVCMOS33",
          isClock: isClk,
          clockPeriodNs: isClk ? 10.0 : undefined,
        });
      }
    }
  }
  return rows;
}

/**
 * Flattens all board pins into a single lookup array with category labels.
 */
export function getAllBoardPins(board: BoardPreset): PeripheralPin[] {
  const list: PeripheralPin[] = [];
  for (const clk of board.clocks) {
    list.push({
      id: clk.name,
      label: `Clock: ${clk.label}`,
      pin: clk.pin,
      iostandard: clk.iostandard,
      dir: "input",
      category: "Clock",
    });
  }
  const categories: Array<[keyof BoardPreset["peripherals"], string]> = [
    ["switches", "Switch"],
    ["leds", "LED"],
    ["buttons", "Button"],
    ["sevenSegment", "7-Segment"],
    ["uart", "UART"],
  ];
  for (const [key, label] of categories) {
    for (const item of board.peripherals[key] || []) {
      list.push({ ...item, category: label });
    }
  }
  return list;
}

/**
 * Automatically maps extracted Verilog ports to matching board pins by name/alias.
 */
export function autoMapPortsToBoard(
  ports: PortConstraintRow[],
  board: BoardPreset
): PortConstraintRow[] {
  const allPins = getAllBoardPins(board);

  return ports.map((row) => {
    const norm = row.portName.toLowerCase();

    // 1. Clock match
    if (row.isClock || /^(clk|clock|clk100mhz|sys_clk|sysclk)$/i.test(norm)) {
      const clk = board.clocks[0];
      if (clk) {
        return {
          ...row,
          packagePin: clk.pin,
          iostandard: clk.iostandard,
          isClock: true,
          clockPeriodNs: clk.periodNs,
          matchedPeripheralLabel: clk.label,
        };
      }
    }

    // 2. Exact case-insensitive ID match (e.g. sw[0], led[3], seg[2], an[0], btnc)
    const exact = allPins.find((p) => p.id.toLowerCase() === norm);
    if (exact) {
      return {
        ...row,
        packagePin: exact.pin,
        iostandard: exact.iostandard,
        matchedPeripheralLabel: exact.label,
      };
    }

    // 3. Common alias match (rst / reset -> center button or active-low reset)
    if (/^(rst|reset|rst_n|resetn)$/i.test(norm)) {
      const rstBtn =
        board.peripherals.buttons.find((b) =>
          /reset|btnc|btn\[0\]/i.test(b.id)
        ) || board.peripherals.buttons[0];
      if (rstBtn) {
        return {
          ...row,
          packagePin: rstBtn.pin,
          iostandard: rstBtn.iostandard,
          matchedPeripheralLabel: rstBtn.label,
        };
      }
    }

    // 4. UART TX/RX aliases
    if (/^(rx|uart_rx|rsrx)$/i.test(norm) && board.peripherals.uart[0]) {
      const uRx = board.peripherals.uart[0];
      return {
        ...row,
        packagePin: uRx.pin,
        iostandard: uRx.iostandard,
        matchedPeripheralLabel: uRx.label,
      };
    }
    if (/^(tx|uart_tx|rstx)$/i.test(norm) && board.peripherals.uart[1]) {
      const uTx = board.peripherals.uart[1];
      return {
        ...row,
        packagePin: uTx.pin,
        iostandard: uTx.iostandard,
        matchedPeripheralLabel: uTx.label,
      };
    }

    return row;
  });
}

/**
 * Generates a complete, Vivado-compliant .xdc file from the mapped rows and board preset.
 */
export function generateXdcContent(
  rows: PortConstraintRow[],
  board: BoardPreset
): string {
  const lines: string[] = [
    `## ============================================================================`,
    `## Generated by VivadoLite Studio — Visual XDC Pin Planner`,
    `## Target Board : ${board.name} (${board.part})`,
    `## SPI Flash    : ${board.spiFlashPart}`,
    `## ============================================================================`,
    ``,
    `## Bitstream & Voltage Configuration`,
    `set_property CFGBVS ${board.cfgbvs} [current_design]`,
    `set_property CONFIG_VOLTAGE ${board.configVoltage.toFixed(1)} [current_design]`,
    `set_property BITSTREAM.GENERAL.COMPRESS TRUE [current_design]`,
    `set_property BITSTREAM.CONFIG.SPI_BUSWIDTH ${board.spiBusWidth} [current_design]`,
    ``,
  ];

  const assignedRows = rows.filter((r) => r.packagePin.trim() !== "");

  // Emit clock constraints first
  const clockRows = assignedRows.filter((r) => r.isClock);
  if (clockRows.length > 0) {
    lines.push(`## Clock Signals`);
    for (const clk of clockRows) {
      const period = (clk.clockPeriodNs || 10.0).toFixed(2);
      const half = ((clk.clockPeriodNs || 10.0) / 2).toFixed(2);
      lines.push(
        `set_property -dict { PACKAGE_PIN ${clk.packagePin} IOSTANDARD ${clk.iostandard} } [get_ports { ${clk.portName} }];`
      );
      lines.push(
        `create_clock -add -name sys_clk_${clk.portName.replace(/[^a-zA-Z0-9_]/g, "_")} -period ${period} -waveform {0 ${half}} [get_ports { ${clk.portName} }];`
      );
    }
    lines.push(``);
  }

  // Emit I/O port constraints
  const ioRows = assignedRows.filter((r) => !r.isClock);
  if (ioRows.length > 0) {
    lines.push(`## I/O Port Assignments`);
    for (const row of ioRows) {
      const dictProps = [
        `PACKAGE_PIN ${row.packagePin}`,
        `IOSTANDARD ${row.iostandard}`,
      ];
      if (row.pulltype && row.pulltype !== "NONE") {
        dictProps.push(`PULLTYPE ${row.pulltype}`);
      }
      if (row.slew && row.direction !== "input") {
        dictProps.push(`SLEW ${row.slew}`);
      }
      const comment = row.matchedPeripheralLabel
        ? ` ;# ${row.matchedPeripheralLabel}`
        : "";
      lines.push(
        `set_property -dict { ${dictProps.join(" ")} } [get_ports { ${row.portName} }];${comment}`
      );
    }
  }

  return lines.join("\n") + "\n";
}
