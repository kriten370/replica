import React, { useState } from "react";
import { BoardPreset } from "../types/boards";
import packagesData from "../data/packages.json";
import { Layers, Info, Cpu, Pin } from "lucide-react";

interface PackageDieViewerProps {
  currentBoard: BoardPreset;
}

export const PackageDieViewer: React.FC<PackageDieViewerProps> = ({ currentBoard }) => {
  const pkgKey = (currentBoard.package || "cpg236").toLowerCase() as keyof typeof packagesData.packages;
  const pkg = packagesData.packages[pkgKey] || packagesData.packages["cpg236"];

  const [selectedPin, setSelectedPin] = useState<{ pin: string; bank?: string; label?: string } | null>(null);

  // Map board pins into a lookup set
  const assignedPinsMap = new Map<string, string>();
  for (const clk of currentBoard.clocks) {
    assignedPinsMap.set(clk.pin.toUpperCase(), `Clock: ${clk.label}`);
  }
  for (const cat of Object.values(currentBoard.peripherals)) {
    for (const p of cat || []) {
      assignedPinsMap.set(p.pin.toUpperCase(), p.label);
    }
  }

  // Derive pseudo-bank assignments for visual rendering
  const getBankForPin = (row: string, col: number) => {
    if (row <= "D" && col <= 9) return "14";
    if (row <= "D") return "15";
    if (row >= "R" && col <= 9) return "16";
    if (row >= "R") return "34";
    if (col >= 8 && col <= 12 && row >= "G" && row <= "M") return "0";
    return "35";
  };

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-4 gap-3 p-3 h-full overflow-hidden select-none text-[12px]"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      {/* 2D BGA Ball Grid Area */}
      <div
        className="lg:col-span-3 flex flex-col gap-2 h-full overflow-hidden rounded-[2px] border p-3"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
      >
        <div
          className="flex flex-wrap items-center justify-between border-b pb-2 gap-2"
          style={{ borderColor: "var(--border-main)" }}
        >
          <div>
            <h2 className="text-[12px] font-bold text-[var(--text-main)] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              <span>Physical Package Floorplanner (BGA Ball Grid: {pkg.name})</span>
            </h2>
            <p className="text-[10.5px] text-[var(--text-secondary)]">
              Device: <strong className="font-mono text-blue-600">{currentBoard.part}</strong> • Target: {currentBoard.name}
            </p>
          </div>

          {/* Bank Legend */}
          <div className="flex items-center gap-2.5 text-[10.5px] font-mono">
            {Object.entries(pkg.banks).map(([bankId, info]) => (
              <div key={bankId} className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-[1px]" style={{ backgroundColor: info.color }} />
                <span className="text-[var(--text-secondary)]">{bankId === "0" ? "Cfg (B0)" : `B${bankId}`}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 ml-1 border-l pl-2" style={{ borderColor: "var(--border-main)" }}>
              <span className="w-2.5 h-2.5 rounded-[1px] bg-blue-500 ring-2 ring-blue-300 dark:ring-blue-700" />
              <span className="text-blue-600 dark:text-blue-400 font-bold">Assigned</span>
            </div>
          </div>
        </div>

        {/* BGA Ball Grid View */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-2">
          <div
            className="inline-block p-3 rounded-[2px] border shadow-sm"
            style={{ backgroundColor: "var(--bg-app)", borderColor: "var(--border-main)" }}
          >
            {/* Column Numbers Header */}
            <div className="flex gap-1 mb-1 pl-5">
              {pkg.cols.map((col) => (
                <div key={col} className="w-5 text-center text-[9.5px] font-mono font-bold text-[var(--text-muted)]">
                  {col}
                </div>
              ))}
            </div>

            {/* Grid Rows */}
            {pkg.rows.map((row) => (
              <div key={row} className="flex items-center gap-1 mb-1">
                <div className="w-4 text-right text-[9.5px] font-mono font-bold text-[var(--text-muted)] mr-1">
                  {row}
                </div>
                {pkg.cols.map((col) => {
                  const pinId = `${row}${col}`;
                  const isAssigned = assignedPinsMap.has(pinId);
                  const bankId = getBankForPin(row, col);
                  const banksMap = pkg.banks as Record<string, { name: string; color: string }>;
                  const bankInfo = banksMap[bankId] || Object.values(banksMap)[0] || { name: "I/O", color: "#0284c7" };

                  return (
                    <button
                      key={pinId}
                      onClick={() =>
                        setSelectedPin({
                          pin: pinId,
                          bank: bankId,
                          label: assignedPinsMap.get(pinId) || "Unassigned General I/O",
                        })
                      }
                      title={`${pinId} (Bank ${bankId}) - ${assignedPinsMap.get(pinId) || "Unassigned"}`}
                      className={`w-5 h-5 rounded-[1px] text-[8.5px] font-mono font-bold transition-all flex items-center justify-center ${
                        isAssigned
                          ? "ring-2 ring-blue-500 text-white font-extrabold shadow-sm scale-105 z-10"
                          : "opacity-80 hover:opacity-100 hover:scale-110"
                      }`}
                      style={{
                        backgroundColor: isAssigned ? "#2563eb" : bankInfo.color,
                        color: "#ffffff",
                      }}
                    >
                      {row}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Selected Ball Pin Properties */}
      <div
        className="flex flex-col gap-3 rounded-[2px] border p-3"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center gap-2 border-b pb-2 font-bold text-[12px]" style={{ borderColor: "var(--border-main)" }}>
          <Pin className="w-4 h-4 text-blue-600" />
          <span>Package Pin Properties</span>
        </div>

        {selectedPin ? (
          <div className="space-y-3 font-mono text-[11px]">
            <div className="p-2.5 rounded-[2px] border bg-[var(--bg-app)]" style={{ borderColor: "var(--border-main)" }}>
              <span className="text-[var(--text-secondary)] text-[10px] block">Package Pin Site</span>
              <span className="text-xl font-bold text-blue-600">{selectedPin.pin}</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between border-b pb-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[var(--text-secondary)]">I/O Bank:</span>
                <span className="font-bold text-[var(--text-main)]">Bank {selectedPin.bank}</span>
              </div>
              <div className="flex justify-between border-b pb-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[var(--text-secondary)]">Assignment:</span>
                <span className="font-bold text-emerald-600 truncate max-w-[140px]">{selectedPin.label}</span>
              </div>
              <div className="flex justify-between border-b pb-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[var(--text-secondary)]">Default Standard:</span>
                <span>LVCMOS33</span>
              </div>
              <div className="flex justify-between border-b pb-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[var(--text-secondary)]">Drive Strength:</span>
                <span>12 mA</span>
              </div>
              <div className="flex justify-between border-b pb-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[var(--text-secondary)]">Slew Rate:</span>
                <span>SLOW</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-[var(--text-secondary)]">
            <Info className="w-8 h-8 text-[var(--text-muted)] mb-2" />
            <p className="text-[11px]">Click on any BGA ball in the grid to inspect its bank, site location, and I/O assignment.</p>
          </div>
        )}
      </div>
    </div>
  );
};
