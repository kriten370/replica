import React from "react";
import {
  FolderOpen,
  Save,
  Undo2,
  Redo2,
  Play,
  Layers,
  Binary,
  Zap,
  HardDrive,
  Activity,
  GitFork,
  Settings,
  ShieldCheck,
  RefreshCw,
  TerminalSquare,
  Sliders,
  Sparkles
} from "lucide-react";
import { BoardPreset } from "../../types/boards";

interface MainToolbarProps {
  currentBoard: BoardPreset;
  isBusy: boolean;
  onRunSynth: () => void;
  onRunImpl: () => void;
  onRunSim: () => void;
  onOpenSchematic: () => void;
  onOpenFlasher: () => void;
  onOpenBitstream?: () => void;
  onOpenVio?: () => void;
  onOpenTerminal?: () => void;
  onOpenIpCatalog?: () => void;
  onOpenSettings: () => void;
  onSaveFile: () => void;
}

export const MainToolbar: React.FC<MainToolbarProps> = ({
  currentBoard,
  isBusy,
  onRunSynth,
  onRunImpl,
  onRunSim,
  onOpenSchematic,
  onOpenFlasher,
  onOpenBitstream,
  onOpenVio,
  onOpenTerminal,
  onOpenIpCatalog,
  onOpenSettings,
  onSaveFile,
}) => {
  return (
    <div
      className="flex items-center justify-between h-[28px] px-2 border-b select-none"
      style={{
        backgroundColor: "var(--bg-header)",
        borderColor: "var(--border-main)",
        color: "var(--text-main)",
      }}
    >
      {/* Flat icon action buttons */}
      <div className="flex items-center gap-1">
        <button
          onClick={onSaveFile}
          className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
          title="Save Active File (Ctrl+S)"
        >
          <Save className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        </button>

        <div className="w-[1px] h-3.5 bg-[var(--border-main)] mx-0.5" />

        <button
          disabled
          className="p-1 rounded-[2px] opacity-40 cursor-not-allowed"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        <button
          disabled
          className="p-1 rounded-[2px] opacity-40 cursor-not-allowed"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-[1px] h-3.5 bg-[var(--border-main)] mx-0.5" />

        {/* Synthesis */}
        <button
          onClick={onRunSynth}
          disabled={isBusy}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[11px] font-medium transition-colors disabled:opacity-50"
          title="Run RTL Synthesis (F5)"
        >
          <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 fill-emerald-600 dark:fill-emerald-400" />
          <span>Synthesis</span>
        </button>

        {/* Implementation */}
        <button
          onClick={onRunImpl}
          disabled={isBusy}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[11px] font-medium transition-colors disabled:opacity-50"
          title="Run Implementation & Place & Route (F6)"
        >
          <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Implementation</span>
        </button>

        {/* Program Device */}
        <button
          onClick={onOpenFlasher}
          disabled={isBusy}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[11px] font-medium transition-colors disabled:opacity-50"
          title="Open Hardware Manager & Flash FPGA"
        >
          <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 fill-amber-600 dark:fill-amber-400" />
          <span>Program Device</span>
        </button>

        <div className="w-[1px] h-3.5 bg-[var(--border-main)] mx-0.5" />

        {/* Simulation */}
        <button
          onClick={onRunSim}
          className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
          title="Run Behavioral Simulation (xsim / iverilog)"
        >
          <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
        </button>

        {/* Schematic */}
        <button
          onClick={onOpenSchematic}
          className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
          title="Open Elaborated / Synthesized Schematic"
        >
          <GitFork className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
        </button>

        {/* Bitstream Inspector */}
        <button
          onClick={onOpenBitstream}
          className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
          title="Open Bitstream Binary Inspector"
        >
          <Binary className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        </button>

        {/* IP Catalog */}
        {onOpenIpCatalog && (
          <button
            onClick={onOpenIpCatalog}
            className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
            title="Open IP Catalog / Wizard"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          </button>
        )}

        {/* Virtual I/O */}
        {onOpenVio && (
          <button
            onClick={onOpenVio}
            className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
            title="Open Virtual I/O (VIO) Stimulator"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          </button>
        )}

        {/* Serial Terminal */}
        {onOpenTerminal && (
          <button
            onClick={onOpenTerminal}
            className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
            title="Open Hardware Serial Terminal (UART)"
          >
            <TerminalSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          </button>
        )}

        <div className="w-[1px] h-3.5 bg-[var(--border-main)] mx-0.5" />

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] transition-colors"
          title="Project Settings"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right side: target part display chip */}
      <div className="flex items-center gap-2 text-[11px]">
        <span className="text-[var(--text-muted)]">Target:</span>
        <span
          onClick={onOpenSettings}
          className="font-mono font-medium px-1.5 py-0.2 rounded-[2px] border cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
          style={{
            borderColor: "var(--border-main)",
            backgroundColor: "var(--bg-surface)",
          }}
          title="Click to modify target device"
        >
          {currentBoard.part} ({currentBoard.name})
        </span>
      </div>
    </div>
  );
};
