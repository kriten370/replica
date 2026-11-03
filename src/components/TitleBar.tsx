import React from "react";
import { Cpu, Play, Zap, Terminal, Activity, Layers, Download, CheckCircle2 } from "lucide-react";
import { BoardPreset } from "../types/boards";

interface TitleBarProps {
  currentBoard: BoardPreset;
  onBoardChange: (boardId: string) => void;
  boards: BoardPreset[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  onRunSynth: () => void;
  onRunImpl: () => void;
  onOpenFlasher: () => void;
  isBusy: boolean;
  statusText: string;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  currentBoard,
  onBoardChange,
  boards,
  activeTab,
  onTabChange,
  onRunSynth,
  onRunImpl,
  onOpenFlasher,
  isBusy,
  statusText,
}) => {
  const tabs = [
    { id: "editor", label: "RTL Editor" },
    { id: "pinplanner", label: "Pin Planner" },
    { id: "package", label: "Die & Package" },
    { id: "schematic", label: "RTL Schematic" },
    { id: "simulation", label: "Waveforms" },
    { id: "dashboard", label: "Timing & Signoff" },
    { id: "flasher", label: "JTAG Flasher" },
    { id: "terminal", label: "UART Terminal" },
    { id: "ipwizard", label: "IP Wizard" },
    { id: "vio", label: "Virtual I/O" },
    { id: "bitstream", label: "Bitstream Inspector" },
  ];

  return (
    <header className="glass-panel border-b border-slate-800 px-4 py-2.5 flex flex-col gap-2 select-none sticky top-0 z-50">
      {/* Top row: Brand, Board selector, Toolchain status & Action buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                VivadoLite <span className="text-cyan-400 font-mono text-xs px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/60">STUDIO</span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">Clean-Room FPGA IDE • Dual-Backend Engine</p>
          </div>

          <div className="h-5 w-px bg-slate-800 mx-2" />

          {/* Board Selector */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">Target:</span>
            <select
              value={currentBoard.id}
              onChange={(e) => onBoardChange(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 rounded-md px-2.5 py-1 text-xs font-medium focus:border-cyan-500 focus:outline-none"
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.part})
                </option>
              ))}
            </select>
          </div>

          {/* Local Vivado Toolchain Active Status Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800/60 text-emerald-300 text-[11px] font-mono">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Vivado 2023.2 Ready</span>
          </div>
        </div>

        {/* Action Buttons: Run Synthesis, Implementation, Hardware Flashing */}
        <div className="flex items-center gap-2">
          {statusText && (
            <span className="text-xs text-cyan-400 font-mono mr-2 animate-pulse">
              {statusText}
            </span>
          )}

          <button
            onClick={onRunSynth}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors disabled:opacity-50"
            title="Run RTL Synthesis (Dual Mode: Yosys / Headless Vivado)"
          >
            <Play className="w-3.5 h-3.5 text-cyan-400" />
            <span>Synthesis</span>
          </button>

          <button
            onClick={onRunImpl}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors disabled:opacity-50"
            title="Run Place & Route and Generate Bitstream"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>Implement & Bitstream</span>
          </button>

          <button
            onClick={onOpenFlasher}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/25 transition-all disabled:opacity-50"
            title="Auto-detect FPGA and Flash .bit over USB-JTAG"
          >
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>Program FPGA</span>
          </button>
        </div>
      </div>

      {/* Bottom row: Feature Navigation Tabs */}
      <nav className="flex items-center gap-1 border-t border-slate-800/80 pt-1.5 overflow-x-auto text-xs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1 rounded-md font-medium transition-all whitespace-nowrap ${
                isActive
                  ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
