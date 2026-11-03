import React from "react";
import { CheckCircle2, AlertCircle, Wifi, Cpu, HardDrive, Zap } from "lucide-react";
import { BoardPreset } from "../../types/boards";

interface StatusBarProps {
  currentBoard: BoardPreset;
  isConnected: boolean;
  statusText: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  currentBoard,
  isConnected,
  statusText,
}) => {
  return (
    <footer
      className="flex items-center justify-between h-[22px] px-3 border-t select-none text-[11px] font-sans"
      style={{
        backgroundColor: "var(--bg-header)",
        borderColor: "var(--border-main)",
        color: "var(--text-secondary)",
      }}
    >
      {/* Left: Overall EDA Flow State */}
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-500" : "bg-cyan-500"}`} />
        <span className="font-medium text-[var(--text-main)]">
          {statusText || "Ready"}
        </span>
      </div>

      {/* Right: Environment, Part, Board, Toolchain and Connection Status */}
      <div className="flex items-center gap-3 font-mono text-[10.5px]">
        <div className="flex items-center gap-1">
          <span className="text-[var(--text-muted)]">Part:</span>
          <span className="text-[var(--text-main)] font-semibold">{currentBoard.part}</span>
        </div>

        <span className="text-[var(--border-main)]">|</span>

        <div className="flex items-center gap-1">
          <span className="text-[var(--text-muted)]">Board:</span>
          <span className="text-[var(--text-main)]">{currentBoard.name}</span>
        </div>

        <span className="text-[var(--border-main)]">|</span>

        <div className="flex items-center gap-1">
          <span className="text-[var(--text-muted)]">Toolchain:</span>
          <span className="text-[var(--text-main)]">
            {isConnected ? "D:\\Vivado\\2023.2" : "Browser Web EDA Engine"}
          </span>
        </div>

        <span className="text-[var(--border-main)]">|</span>

        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-cyan-500"}`} />
          <span className={isConnected ? "text-emerald-700 dark:text-emerald-400 font-bold" : "text-cyan-700 dark:text-cyan-400 font-bold"}>
            {isConnected ? "Connected (localhost:8000)" : "Standalone Web EDA (Browser Active)"}
          </span>
        </div>
      </div>
    </footer>
  );
};
