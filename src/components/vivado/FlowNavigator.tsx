import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Settings,
  PlusCircle,
  FileCode2,
  Box,
  Play,
  Layers,
  GitFork,
  HardDrive,
  Zap,
  Activity,
  Binary,
  Compass
} from "lucide-react";

interface FlowNavigatorProps {
  activeTab: string;
  onSelectView: (tabId: string) => void;
  onRunSynth: () => void;
  onRunImpl: () => void;
  onRunSim: () => void;
  onOpenSettings: () => void;
  onOpenTemplates: () => void;
  synthDone: boolean;
  implDone: boolean;
  bitstreamDone: boolean;
}

export const FlowNavigator: React.FC<FlowNavigatorProps> = ({
  activeTab,
  onSelectView,
  onRunSynth,
  onRunImpl,
  onRunSim,
  onOpenSettings,
  onOpenTemplates,
  synthDone,
  implDone,
  bitstreamDone,
}) => {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    project: false,
    simulation: false,
    rtl: false,
    synthesis: false,
    implementation: false,
    program: false,
  });

  const toggleSection = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <aside
      className="w-full h-full flex flex-col border-r select-none overflow-y-auto text-[11px]"
      style={{
        backgroundColor: "var(--bg-nav)",
        borderColor: "var(--border-main)",
        color: "var(--text-main)",
      }}
    >
      {/* Navigator Title */}
      <div
        className="px-3 py-1.5 font-bold uppercase tracking-wider text-[11px] border-b flex items-center justify-between"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-main)",
          color: "var(--text-secondary)",
        }}
      >
        <span className="flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          Flow Navigator
        </span>
      </div>

      <div className="flex flex-col py-1">
        {/* ==================== 1. PROJECT MANAGER ==================== */}
        <div>
          <button
            onClick={() => toggleSection("project")}
            className="w-full px-2 py-1 flex items-center gap-1 font-bold text-[10.5px] uppercase tracking-wide hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            {collapsed.project ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>Project Manager</span>
          </button>
          {!collapsed.project && (
            <div className="flex flex-col pl-4 pr-1 py-0.5 space-y-0.5">
              <button
                onClick={onOpenSettings}
                className="w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
              >
                Settings
              </button>
              <button
                onClick={onOpenTemplates}
                className="w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
              >
                Language Templates
              </button>
              <button
                onClick={() => onSelectView("ipwizard")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "ipwizard" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                IP Catalog
              </button>
            </div>
          )}
        </div>

        {/* ==================== 2. SIMULATION ==================== */}
        <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
          <button
            onClick={() => toggleSection("simulation")}
            className="w-full px-2 py-1 flex items-center gap-1 font-bold text-[10.5px] uppercase tracking-wide hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            {collapsed.simulation ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>Simulation</span>
          </button>
          {!collapsed.simulation && (
            <div className="flex flex-col pl-4 pr-1 py-0.5 space-y-0.5">
              <button
                onClick={onRunSim}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] flex items-center justify-between ${
                  activeTab === "simulation" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                <span>Run Simulation</span>
              </button>
            </div>
          )}
        </div>

        {/* ==================== 3. RTL ANALYSIS ==================== */}
        <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
          <button
            onClick={() => toggleSection("rtl")}
            className="w-full px-2 py-1 flex items-center gap-1 font-bold text-[10.5px] uppercase tracking-wide hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            {collapsed.rtl ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>RTL Analysis</span>
          </button>
          {!collapsed.rtl && (
            <div className="flex flex-col pl-4 pr-1 py-0.5 space-y-0.5">
              <button
                onClick={() => onSelectView("schematic")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "schematic" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Open Elaborated Design (Schematic)
              </button>
              <button
                onClick={() => onSelectView("pinplanner")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "pinplanner" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                I/O Pin Planning (XDC)
              </button>
              <button
                onClick={() => onSelectView("package")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "package" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Package Ball Grid View
              </button>
            </div>
          )}
        </div>

        {/* ==================== 4. SYNTHESIS ==================== */}
        <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
          <button
            onClick={() => toggleSection("synthesis")}
            className="w-full px-2 py-1 flex items-center gap-1 font-bold text-[10.5px] uppercase tracking-wide hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            {collapsed.synthesis ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>Synthesis</span>
            {synthDone && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 ml-auto mr-1" />}
          </button>
          {!collapsed.synthesis && (
            <div className="flex flex-col pl-4 pr-1 py-0.5 space-y-0.5">
              <button
                onClick={onRunSynth}
                className="w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
              >
                Run Synthesis
              </button>
              <button
                onClick={() => onSelectView("schematic")}
                className="w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
              >
                Open Synthesized Design
              </button>
            </div>
          )}
        </div>

        {/* ==================== 5. IMPLEMENTATION ==================== */}
        <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
          <button
            onClick={() => toggleSection("implementation")}
            className="w-full px-2 py-1 flex items-center gap-1 font-bold text-[10.5px] uppercase tracking-wide hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            {collapsed.implementation ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>Implementation</span>
            {implDone && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 ml-auto mr-1" />}
          </button>
          {!collapsed.implementation && (
            <div className="flex flex-col pl-4 pr-1 py-0.5 space-y-0.5">
              <button
                onClick={onRunImpl}
                className="w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
              >
                Run Implementation
              </button>
              <button
                onClick={() => onSelectView("dashboard")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "dashboard" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Open Implemented Design (Timing/STA)
              </button>
              <button
                onClick={() => onSelectView("package")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "package" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Open Device Package Floorplan
              </button>
            </div>
          )}
        </div>

        {/* ==================== 6. PROGRAM AND DEBUG ==================== */}
        <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
          <button
            onClick={() => toggleSection("program")}
            className="w-full px-2 py-1 flex items-center gap-1 font-bold text-[10.5px] uppercase tracking-wide hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            {collapsed.program ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>Program and Debug</span>
            {bitstreamDone && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 ml-auto mr-1" />}
          </button>
          {!collapsed.program && (
            <div className="flex flex-col pl-4 pr-1 py-0.5 space-y-0.5">
              <button
                onClick={() => onSelectView("bitstream")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "bitstream" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Generate Bitstream / Inspector
              </button>
              <button
                onClick={() => onSelectView("flasher")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "flasher" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Open Hardware Manager
              </button>
              <button
                onClick={() => onSelectView("vio")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "vio" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Virtual I/O (VIO)
              </button>
              <button
                onClick={() => onSelectView("terminal")}
                className={`w-full text-left px-2 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] ${
                  activeTab === "terminal" ? "font-bold text-blue-600 dark:text-blue-400 bg-[var(--bg-selected)]" : "text-[var(--text-secondary)]"
                }`}
              >
                Serial Terminal (UART)
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
