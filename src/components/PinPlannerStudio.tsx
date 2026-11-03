import React, { useState, useMemo } from "react";
import { BoardPreset, PortConstraintRow } from "../types/boards";
import {
  extractVerilogPorts,
  autoMapPortsToBoard,
  getAllBoardPins,
  generateXdcContent,
} from "../utils/xdcEngine";
import { Wand2, Download, Table, FileText, CheckCircle, Save, Check } from "lucide-react";

interface PinPlannerStudioProps {
  currentBoard: BoardPreset;
  verilogCode: string;
  onSaveXdc?: (content: string) => void;
}

const IO_STANDARDS = ["LVCMOS33", "LVCMOS25", "LVCMOS18", "LVCMOS15", "LVTTL"];

export const PinPlannerStudio: React.FC<PinPlannerStudioProps> = ({
  currentBoard,
  verilogCode,
  onSaveXdc,
}) => {
  const allBoardPins = useMemo(
    () => getAllBoardPins(currentBoard),
    [currentBoard]
  );

  const [rows, setRows] = useState<PortConstraintRow[]>(() =>
    autoMapPortsToBoard(extractVerilogPorts(verilogCode), currentBoard)
  );
  const [saved, setSaved] = useState(false);

  const handleAutoMap = () => {
    const extracted = extractVerilogPorts(verilogCode);
    setRows(autoMapPortsToBoard(extracted, currentBoard));
  };

  const updateRow = (index: number, patch: Partial<PortConstraintRow>) => {
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...patch } : r))
    );
  };

  const xdcPreview = useMemo(
    () => generateXdcContent(rows, currentBoard),
    [rows, currentBoard]
  );

  const handleSaveToProject = () => {
    if (onSaveXdc) {
      onSaveXdc(xdcPreview);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const downloadXdc = () => {
    const blob = new Blob([xdcPreview], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentBoard.id}_constraints.xdc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-3 h-full overflow-hidden select-none text-[12px]"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      {/* Left Column: Interactive Pin Assignment Table */}
      <div className="flex flex-col gap-2 h-full overflow-hidden">
        {/* Toolbar Banner */}
        <div
          className="flex items-center justify-between p-2.5 rounded-[2px] border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
        >
          <div>
            <h2 className="text-[12px] font-bold text-[var(--text-main)] flex items-center gap-1.5">
              <Table className="w-3.5 h-3.5 text-blue-600" />
              <span>I/O Ports Planning & Physical Constraints</span>
            </h2>
            <p className="text-[10.5px] text-[var(--text-secondary)]">
              Target Device: <strong className="text-blue-600 font-mono">{currentBoard.part}</strong> ({currentBoard.name})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoMap}
              className="flex items-center gap-1 px-2 py-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[11px] font-medium transition-colors"
              style={{ borderColor: "var(--border-main)" }}
              title="Automatically map ports to onboard pins from RTL port names"
            >
              <Wand2 className="w-3 h-3 text-blue-600" />
              <span>Auto-Map</span>
            </button>

            {onSaveXdc && (
              <button
                onClick={handleSaveToProject}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[11px] font-bold border transition-colors ${
                  saved
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                }`}
                title="Save current pin mapping to basys3.xdc"
              >
                {saved ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3" />}
                <span>{saved ? "Saved to XDC" : "Save Constraints"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Table Container */}
        <div
          className="flex-1 overflow-y-auto rounded-[2px] border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
        >
          <table className="w-full border-collapse text-left text-[11px] font-mono">
            <thead
              className="sticky top-0 border-b text-[10px] uppercase font-bold"
              style={{ backgroundColor: "var(--bg-header)", borderColor: "var(--border-main)", color: "var(--text-secondary)" }}
            >
              <tr>
                <th className="py-1 px-2 w-8">#</th>
                <th className="py-1 px-2">Port Name</th>
                <th className="py-1 px-2">Dir</th>
                <th className="py-1 px-2">Board Peripheral</th>
                <th className="py-1 px-2">Package Pin</th>
                <th className="py-1 px-2">I/O Standard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-main)] text-[10.5px]">
              {rows.map((row, idx) => (
                <tr key={`${row.portName}-${idx}`} className="hover:bg-[var(--bg-hover)] transition-colors">
                  <td className="py-1 px-2 text-[var(--text-muted)]">{idx + 1}</td>
                  <td className="py-1 px-2 font-bold text-blue-600 dark:text-blue-400">{row.portName}</td>
                  <td className="py-1 px-2 text-[var(--text-secondary)]">{row.direction}</td>
                  <td className="py-1 px-2">
                    <select
                      value={row.packagePin}
                      onChange={(e) => {
                        const pin = e.target.value;
                        const match = allBoardPins.find((p) => p.pin.toUpperCase() === pin.toUpperCase());
                        updateRow(idx, {
                          packagePin: pin,
                          matchedPeripheralLabel: match ? match.label : "",
                        });
                      }}
                      className="w-full bg-[var(--bg-app)] border px-1 py-0.5 rounded-[1px] text-[var(--text-main)] focus:outline-none"
                      style={{ borderColor: "var(--border-main)" }}
                    >
                      <option value="">-- Unassigned --</option>
                      {allBoardPins.map((p) => (
                        <option key={p.pin} value={p.pin}>
                          {p.label} ({p.pin})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1 px-2">
                    <span className="font-bold text-[var(--text-main)]">{row.packagePin || "UNASSIGNED"}</span>
                  </td>
                  <td className="py-1 px-2">
                    <select
                      value={row.iostandard}
                      onChange={(e) => updateRow(idx, { iostandard: e.target.value })}
                      className="bg-[var(--bg-app)] border px-1 py-0.5 rounded-[1px] text-[var(--text-main)] focus:outline-none"
                      style={{ borderColor: "var(--border-main)" }}
                    >
                      {IO_STANDARDS.map((std) => (
                        <option key={std} value={std}>
                          {std}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: Live Generated XDC Preview */}
      <div
        className="flex flex-col h-full rounded-[2px] border overflow-hidden"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
      >
        <div
          className="flex items-center justify-between px-3 py-1.5 border-b font-mono text-[11px] font-bold"
          style={{ backgroundColor: "var(--bg-header)", borderColor: "var(--border-main)", color: "var(--text-secondary)" }}
        >
          <div className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-amber-600" />
            <span>Generated Constraints Preview (basys3.xdc)</span>
          </div>

          <button
            onClick={downloadXdc}
            className="flex items-center gap-1 px-2 py-0.5 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[10px] transition-colors"
            style={{ borderColor: "var(--border-main)" }}
            title="Download XDC file"
          >
            <Download className="w-3 h-3" />
            <span>Export</span>
          </button>
        </div>

        <pre
          className="flex-1 p-3 overflow-auto font-mono text-[11px] leading-relaxed select-text"
          style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
        >
          <code>{xdcPreview}</code>
        </pre>
      </div>
    </div>
  );
};
