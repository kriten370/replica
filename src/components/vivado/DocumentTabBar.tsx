import React from "react";
import { X, FileCode, Pin, GitFork, Activity, ShieldCheck, HardDrive, Binary, Box, Terminal } from "lucide-react";

export interface DocumentTab {
  id: string;
  label: string;
  type: string;
  closeable?: boolean;
}

interface DocumentTabBarProps {
  tabs: DocumentTab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
}

export const DocumentTabBar: React.FC<DocumentTabBarProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
}) => {
  const getTabIcon = (type: string) => {
    switch (type) {
      case "editor":
        return <FileCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case "pinplanner":
        return <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case "schematic":
        return <GitFork className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />;
      case "simulation":
        return <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />;
      case "dashboard":
        return <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case "flasher":
        return <HardDrive className="w-3.5 h-3.5 text-amber-500" />;
      case "bitstream":
        return <Binary className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
      case "ipwizard":
        return <Box className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />;
      case "terminal":
        return <Terminal className="w-3.5 h-3.5 text-slate-500" />;
      default:
        return <FileCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
    }
  };

  return (
    <div
      className="flex items-center h-[26px] px-1 border-b select-none overflow-x-auto text-[11px]"
      style={{
        backgroundColor: "var(--bg-header)",
        borderColor: "var(--border-main)",
      }}
    >
      <div className="flex items-center gap-0.5 h-full">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 h-full px-2.5 border-r border-t-[2px] cursor-pointer transition-colors ${
                isActive
                  ? "bg-[var(--bg-surface)] font-bold text-[var(--text-main)]"
                  : "border-t-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
              style={{
                borderColor: "var(--border-main)",
                borderTopColor: isActive ? "var(--accent-blue)" : "transparent",
              }}
            >
              {getTabIcon(tab.type)}
              <span className="truncate max-w-[120px]">{tab.label}</span>
              {tab.closeable !== false && tabs.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  className="p-0.5 hover:bg-[var(--border-subtle)] rounded-[2px] ml-1 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  title="Close Tab"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
