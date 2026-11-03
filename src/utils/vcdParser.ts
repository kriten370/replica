import { VcdData, VcdSignal } from "../types/vcd";

export function parseVcdContent(vcdText: string): VcdData {
  const lines = vcdText.split(/\r?\n/);
  const signalsMap = new Map<string, VcdSignal>();
  let timescale = "1ns";
  let currentTime = 0;
  let maxTime = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("$timescale")) {
      const parts = line.split(/\s+/);
      if (parts.length >= 2) timescale = parts[1];
    } else if (line.startsWith("$var")) {
      // e.g. $var wire 1 ! clk $end or $var wire 4 # val [3:0] $end
      const parts = line.split(/\s+/);
      if (parts.length >= 5) {
        const width = parseInt(parts[2], 10) || 1;
        const id = parts[3];
        const name = parts[4];
        signalsMap.set(id, { id, name, width, changes: [] });
      }
    } else if (line.startsWith("#")) {
      currentTime = parseInt(line.substring(1), 10) || 0;
      if (currentTime > maxTime) maxTime = currentTime;
    } else {
      // Scalar change: 0! or 1!
      // Bus change: b0101 #
      const match = line.match(/^([01xzXZ]|b[01xzXZ]+)\s*([!-~]+)$/);
      if (match) {
        let value = match[1];
        const id = match[2];
        if (value.startsWith("b")) {
          value = value.substring(1);
        }
        const sig = signalsMap.get(id);
        if (sig) {
          sig.changes.push({ time: currentTime, value });
        }
      }
    }
  }

  // Ensure every signal has at least an initial time 0 value
  for (const sig of signalsMap.values()) {
    if (sig.changes.length === 0) {
      sig.changes.push({ time: 0, value: sig.width > 1 ? "0".repeat(sig.width) : "0" });
    }
  }

  return {
    timescale,
    signals: Array.from(signalsMap.values()),
    maxTime: Math.max(maxTime, 50),
  };
}
