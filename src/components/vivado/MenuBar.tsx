import React, { useState, useRef, useEffect } from "react";
import {
  FolderOpen,
  Save,
  Play,
  Layers,
  Zap,
  Activity,
  GitFork,
  Settings,
  HardDrive,
  FileCode,
  CheckCircle2,
  Moon,
  Sun,
  HelpCircle,
  RotateCcw,
  Maximize2
} from "lucide-react";

interface MenuBarProps {
  statusText: string;
  isBusy: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onNewProject: () => void;
  onOpenSettings: () => void;
  onRunSynth: () => void;
  onRunImpl: () => void;
  onRunSim: () => void;
  onOpenSchematic: () => void;
  onOpenFlasher: () => void;
  onSaveFile: () => void;
  onOpenTemplates?: () => void;
  onOpenVio?: () => void;
  onOpenTerminal?: () => void;
  onOpenIpWizard?: () => void;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  statusText,
  isBusy,
  isDark,
  onToggleTheme,
  onNewProject,
  onOpenSettings,
  onRunSynth,
  onRunImpl,
  onRunSim,
  onOpenSchematic,
  onOpenFlasher,
  onSaveFile,
  onOpenTemplates,
  onOpenVio,
  onOpenTerminal,
  onOpenIpWizard,
}) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMenuClick = (menuName: string) => {
    setOpenMenu(openMenu === menuName ? null : menuName);
  };

  const closeMenu = (action?: () => void) => {
    setOpenMenu(null);
    if (action) action();
  };

  return (
    <div
      ref={menuRef}
      className="flex items-center justify-between h-[26px] px-2 border-b select-none text-[12px]"
      style={{
        backgroundColor: "var(--bg-header)",
        borderColor: "var(--border-main)",
        color: "var(--text-main)",
      }}
    >
      {/* Menu dropdowns */}
      <div className="flex items-center gap-0.5">
        {/* File Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("File")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "File" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            File
          </button>
          {openMenu === "File" && (
            <div className="absolute left-0 top-[24px] z-50 w-52 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <button
                onClick={() => closeMenu(onNewProject)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between items-center"
              >
                <span>New Project / Examples...</span>
                <span className="text-[var(--text-muted)] text-[10px]">Ctrl+N</span>
              </button>
              <button
                onClick={() => closeMenu(onSaveFile)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between items-center"
              >
                <span>Save Current File</span>
                <span className="text-[var(--text-muted)] text-[10px]">Ctrl+S</span>
              </button>
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <button
                onClick={() => closeMenu(onOpenSettings)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
              >
                Project Settings...
              </button>
            </div>
          )}
        </div>

        {/* Edit Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("Edit")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "Edit" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            Edit
          </button>
          {openMenu === "Edit" && (
            <div className="absolute left-0 top-[24px] z-50 w-44 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer flex justify-between">
                <span>Undo</span>
                <span className="text-[var(--text-muted)] text-[10px]">Ctrl+Z</span>
              </div>
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer flex justify-between">
                <span>Redo</span>
                <span className="text-[var(--text-muted)] text-[10px]">Ctrl+Y</span>
              </div>
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Find & Replace...</div>
            </div>
          )}
        </div>

        {/* Flow Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("Flow")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "Flow" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            Flow
          </button>
          {openMenu === "Flow" && (
            <div className="absolute left-0 top-[24px] z-50 w-52 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <button
                onClick={() => closeMenu(onRunSim)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between"
              >
                <span>Run Behavioral Simulation</span>
                <span className="text-[var(--text-muted)] text-[10px]">F4</span>
              </button>
              <button
                onClick={() => closeMenu(onRunSynth)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between"
              >
                <span>Run Synthesis</span>
                <span className="text-[var(--text-muted)] text-[10px]">F5</span>
              </button>
              <button
                onClick={() => closeMenu(onRunImpl)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between"
              >
                <span>Run Implementation</span>
                <span className="text-[var(--text-muted)] text-[10px]">F6</span>
              </button>
              <button
                onClick={() => closeMenu(onOpenFlasher)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between"
              >
                <span>Generate Bitstream & Program</span>
                <span className="text-[var(--text-muted)] text-[10px]">F7</span>
              </button>
            </div>
          )}
        </div>

        {/* Tools Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("Tools")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "Tools" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            Tools
          </button>
          {openMenu === "Tools" && (
            <div className="absolute left-0 top-[24px] z-50 w-52 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <button
                onClick={() => closeMenu(onOpenSettings)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
              >
                Settings...
              </button>
              <button
                onClick={() => closeMenu(onOpenTemplates)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
              >
                Language Templates...
              </button>
              <button
                onClick={() => closeMenu(onOpenSchematic)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
              >
                RTL Netlist Schematic Viewer
              </button>
              <button
                onClick={() => closeMenu(onOpenFlasher)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
              >
                Hardware Manager
              </button>
              {onOpenVio && (
                <button
                  onClick={() => closeMenu(onOpenVio)}
                  className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
                >
                  Virtual I/O (VIO) Stimulator
                </button>
              )}
              {onOpenTerminal && (
                <button
                  onClick={() => closeMenu(onOpenTerminal)}
                  className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
                >
                  Hardware Serial Terminal (UART)
                </button>
              )}
              {onOpenIpWizard && (
                <button
                  onClick={() => closeMenu(onOpenIpWizard)}
                  className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)]"
                >
                  IP Catalog / Core Wizard
                </button>
              )}
            </div>
          )}
        </div>

        {/* Reports Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("Reports")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "Reports" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            Reports
          </button>
          {openMenu === "Reports" && (
            <div className="absolute left-0 top-[24px] z-50 w-52 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Report Timing Summary (STA)</div>
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Report Utilization (LUT/FF/BRAM)</div>
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Report Design Rule Checks (DRC)</div>
            </div>
          )}
        </div>

        {/* Window Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("Window")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "Window" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            Window
          </button>
          {openMenu === "Window" && (
            <div className="absolute left-0 top-[24px] z-50 w-44 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Reset Default Layout</div>
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Tile Horizontally</div>
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Tile Vertically</div>
            </div>
          )}
        </div>

        {/* View Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("View")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "View" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            View
          </button>
          {openMenu === "View" && (
            <div className="absolute left-0 top-[24px] z-50 w-44 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <button
                onClick={() => closeMenu(onToggleTheme)}
                className="w-full text-left px-3 py-1 hover:bg-[var(--bg-hover)] flex justify-between items-center"
              >
                <span>{isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Help Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick("Help")}
            className={`px-2 py-0.5 rounded-[2px] transition-colors ${
              openMenu === "Help" ? "bg-[var(--bg-selected)] font-semibold" : "hover:bg-[var(--bg-hover)]"
            }`}
          >
            Help
          </button>
          {openMenu === "Help" && (
            <div className="absolute left-0 top-[24px] z-50 w-48 py-1 bg-[var(--bg-surface)] border border-[var(--border-main)] shadow-sm rounded-[2px] text-[11px]">
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">Vivado 2023.2 User Guide</div>
              <div className="px-3 py-1 hover:bg-[var(--bg-hover)] cursor-pointer">About VivadoLite Studio</div>
            </div>
          )}
        </div>
      </div>

      {/* Far Right: Status Badge & Theme Toggle */}
      <div className="flex items-center gap-3">
        {statusText && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-green)]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{statusText}</span>
          </div>
        )}

        <button
          onClick={onToggleTheme}
          className="p-1 rounded-[2px] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-colors"
          title={isDark ? "Light Theme" : "Dark Theme"}
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
        </button>
      </div>
    </div>
  );
};
