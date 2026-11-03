import React, { useState } from "react";
import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  Pin,
  ChevronDown,
  ChevronRight,
  Plus,
  Layers,
  SlidersHorizontal,
  Trash2,
  CheckCircle2,
  X,
} from "lucide-react";

export interface ProjectFileItem {
  name: string;
  category: "design" | "constraints" | "simulation";
  path: string;
  isTop?: boolean;
}

interface SourcesPanelProps {
  files?: ProjectFileItem[];
  activeFile: string;
  onOpenFile: (fileName: string, viewTab?: string) => void;
  onAddFile?: (name: string, category: "design" | "constraints" | "simulation") => void;
  onDeleteFile?: (fileName: string) => void;
  onSetTop?: (fileName: string) => void;
  targetPart: string;
}

export const SourcesPanel: React.FC<SourcesPanelProps> = ({
  files = [
    { name: "top.v", category: "design", path: "examples/blinky/top.v", isTop: true },
    { name: "basys3.xdc", category: "constraints", path: "examples/blinky/basys3.xdc" },
    { name: "top_tb.v", category: "simulation", path: "examples/blinky/top_tb.v" },
  ],
  activeFile,
  onOpenFile,
  onAddFile,
  onDeleteFile,
  onSetTop,
  targetPart,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    design: true,
    constraints: true,
    constrs_1: true,
    sim: true,
    sim_1: true,
  });

  const [selectedItem, setSelectedItem] = useState<{
    name: string;
    type: string;
    path: string;
    target: string;
    isTop?: boolean;
  }>({
    name: "top.v",
    type: "Verilog RTL Source",
    path: "examples/blinky/top.v",
    target: targetPart,
    isTop: true,
  });

  const [isAddingSource, setIsAddingSource] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [newFileCategory, setNewFileCategory] = useState<"design" | "constraints" | "simulation">("design");

  const toggle = (k: string) => setExpanded((p) => ({ ...p, [k]: !p[k] }));

  const designFiles = files.filter((f) => f.category === "design");
  const constraintFiles = files.filter((f) => f.category === "constraints");
  const simFiles = files.filter((f) => f.category === "simulation");

  const handleCreateFile = () => {
    let name = newFileName.trim();
    if (!name) return;
    if (newFileCategory === "constraints" && !name.endsWith(".xdc")) {
      name += ".xdc";
    } else if (newFileCategory !== "constraints" && !name.endsWith(".v") && !name.endsWith(".sv")) {
      name += ".v";
    }

    if (onAddFile) {
      onAddFile(name, newFileCategory);
    }
    setIsAddingSource(false);
    setNewFileName("");
  };

  return (
    <div
      className="w-full h-full flex flex-col border-r select-none text-[11px]"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-main)",
        color: "var(--text-main)",
      }}
    >
      {/* Upper Half: Sources Tree */}
      <div className="flex-1 flex flex-col border-b border-[var(--border-main)] overflow-hidden">
        {/* Title & Actions */}
        <div
          className="flex items-center justify-between px-2 py-1 font-bold border-b text-[11px]"
          style={{
            backgroundColor: "var(--bg-header)",
            borderColor: "var(--border-main)",
            color: "var(--text-secondary)",
          }}
        >
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Sources ({files.length})</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsAddingSource(!isAddingSource)}
              className="p-0.5 hover:bg-[var(--bg-hover)] rounded-[2px]"
              title="Add Sources..."
            >
              <Plus className="w-3 h-3 text-[var(--text-secondary)]" />
            </button>
          </div>
        </div>

        {/* Add Source Input Row */}
        {isAddingSource && (
          <div
            className="p-2 border-b space-y-1.5 text-[11px]"
            style={{ backgroundColor: "var(--bg-app)", borderColor: "var(--border-main)" }}
          >
            <div className="flex justify-between items-center font-bold text-[10px] text-[var(--text-secondary)]">
              <span>ADD NEW SOURCE FILE</span>
              <button onClick={() => setIsAddingSource(false)} className="hover:text-rose-500">
                <X className="w-3 h-3" />
              </button>
            </div>
            <input
              type="text"
              placeholder="e.g. uart_rx.v"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateFile()}
              className="w-full bg-[var(--bg-surface)] border px-1.5 py-0.5 rounded-[2px] font-mono text-[10px] text-[var(--text-main)] focus:outline-none"
              style={{ borderColor: "var(--border-main)" }}
              autoFocus
            />
            <div className="flex items-center gap-2">
              <select
                value={newFileCategory}
                onChange={(e) => setNewFileCategory(e.target.value as any)}
                className="flex-1 bg-[var(--bg-surface)] border px-1 py-0.5 rounded-[2px] text-[10px] text-[var(--text-main)] focus:outline-none"
                style={{ borderColor: "var(--border-main)" }}
              >
                <option value="design">Design Source (RTL)</option>
                <option value="constraints">Constraints (XDC)</option>
                <option value="simulation">Simulation Testbench</option>
              </select>
              <button
                onClick={handleCreateFile}
                disabled={!newFileName.trim()}
                className="px-2 py-0.5 rounded-[2px] bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold text-[10px]"
              >
                Create
              </button>
            </div>
          </div>
        )}

        {/* Tree Content */}
        <div className="flex-1 overflow-y-auto p-1 font-mono text-[11px]">
          {/* Design Sources */}
          <div>
            <div
              onClick={() => toggle("design")}
              className="flex items-center gap-1 py-0.5 px-1 hover:bg-[var(--bg-hover)] cursor-pointer text-[var(--text-secondary)] font-semibold"
            >
              {expanded.design ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              <FolderOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Design Sources ({designFiles.length})</span>
            </div>

            {expanded.design && (
              <div className="pl-4 space-y-0.5">
                {designFiles.map((file) => (
                  <div
                    key={file.name}
                    onClick={() => {
                      setSelectedItem({
                        name: file.name,
                        type: "Verilog RTL Source",
                        path: file.path,
                        target: targetPart,
                        isTop: file.isTop,
                      });
                      onOpenFile(file.name, "editor");
                    }}
                    className={`flex items-center gap-1.5 py-0.5 px-1.5 rounded-[2px] cursor-pointer group ${
                      activeFile === file.name
                        ? "bg-[var(--bg-selected)] font-semibold text-blue-700 dark:text-blue-300"
                        : "hover:bg-[var(--bg-hover)] text-[var(--text-main)]"
                    }`}
                  >
                    <FileCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">{file.name}</span>
                    {file.isTop && (
                      <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 ml-auto shrink-0">
                        [Top]
                      </span>
                    )}
                    {!file.isTop && onSetTop && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetTop(file.name);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-[9px] hover:text-blue-600 ml-auto shrink-0"
                        title="Set as Top Module"
                      >
                        Set Top
                      </button>
                    )}
                    {file.name !== "top.v" && onDeleteFile && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFile(file.name);
                        }}
                        className="opacity-0 group-hover:opacity-100 hover:text-rose-500 ml-1 shrink-0"
                        title="Delete source file"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Constraints */}
          <div className="mt-1">
            <div
              onClick={() => toggle("constraints")}
              className="flex items-center gap-1 py-0.5 px-1 hover:bg-[var(--bg-hover)] cursor-pointer text-[var(--text-secondary)] font-semibold"
            >
              {expanded.constraints ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              <FolderOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Constraints ({constraintFiles.length})</span>
            </div>

            {expanded.constraints && (
              <div className="pl-4">
                <div
                  onClick={() => toggle("constrs_1")}
                  className="flex items-center gap-1 py-0.5 px-1 hover:bg-[var(--bg-hover)] cursor-pointer text-[var(--text-secondary)]"
                >
                  {expanded.constrs_1 ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  <Folder className="w-3.5 h-3.5 text-amber-500" />
                  <span>constrs_1 (target)</span>
                </div>

                {expanded.constrs_1 && (
                  <div className="pl-4 space-y-0.5">
                    {constraintFiles.map((file) => (
                      <div
                        key={file.name}
                        onClick={() => {
                          setSelectedItem({
                            name: file.name,
                            type: "Xilinx Design Constraints (XDC)",
                            path: file.path,
                            target: targetPart,
                          });
                          onOpenFile(file.name, "pinplanner");
                        }}
                        className={`flex items-center gap-1.5 py-0.5 px-1.5 rounded-[2px] cursor-pointer group ${
                          activeFile === file.name
                            ? "bg-[var(--bg-selected)] font-semibold text-blue-700 dark:text-blue-300"
                            : "hover:bg-[var(--bg-hover)] text-[var(--text-main)]"
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="truncate">{file.name}</span>
                        {file.name !== "basys3.xdc" && onDeleteFile && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteFile(file.name);
                            }}
                            className="opacity-0 group-hover:opacity-100 hover:text-rose-500 ml-auto shrink-0"
                            title="Delete constraint file"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Simulation Sources */}
          <div className="mt-1">
            <div
              onClick={() => toggle("sim")}
              className="flex items-center gap-1 py-0.5 px-1 hover:bg-[var(--bg-hover)] cursor-pointer text-[var(--text-secondary)] font-semibold"
            >
              {expanded.sim ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              <FolderOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Simulation Sources ({simFiles.length})</span>
            </div>

            {expanded.sim && (
              <div className="pl-4">
                <div
                  onClick={() => toggle("sim_1")}
                  className="flex items-center gap-1 py-0.5 px-1 hover:bg-[var(--bg-hover)] cursor-pointer text-[var(--text-secondary)]"
                >
                  {expanded.sim_1 ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  <Folder className="w-3.5 h-3.5 text-amber-500" />
                  <span>sim_1</span>
                </div>

                {expanded.sim_1 && (
                  <div className="pl-4 space-y-0.5">
                    {simFiles.map((file) => (
                      <div
                        key={file.name}
                        onClick={() => {
                          setSelectedItem({
                            name: file.name,
                            type: "Verilog Testbench",
                            path: file.path,
                            target: targetPart,
                          });
                          onOpenFile(file.name, "editor");
                        }}
                        className={`flex items-center gap-1.5 py-0.5 px-1.5 rounded-[2px] cursor-pointer group ${
                          activeFile === file.name
                            ? "bg-[var(--bg-selected)] font-semibold text-blue-700 dark:text-blue-300"
                            : "hover:bg-[var(--bg-hover)] text-[var(--text-main)]"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                        <span className="truncate">{file.name}</span>
                        {file.name !== "top_tb.v" && onDeleteFile && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteFile(file.name);
                            }}
                            className="opacity-0 group-hover:opacity-100 hover:text-rose-500 ml-auto shrink-0"
                            title="Delete simulation file"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lower Half: Source File Properties */}
      <div className="h-44 flex flex-col overflow-hidden">
        <div
          className="flex items-center gap-1.5 px-2 py-1 font-bold border-b text-[11px]"
          style={{
            backgroundColor: "var(--bg-header)",
            borderColor: "var(--border-main)",
            color: "var(--text-secondary)",
          }}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Source File Properties</span>
        </div>

        <div className="flex-1 overflow-y-auto p-2 text-[11px] space-y-1">
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-0.5">
            <span className="text-[var(--text-muted)]">File Name:</span>
            <span className="font-semibold text-[var(--text-main)]">{selectedItem.name}</span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-0.5">
            <span className="text-[var(--text-muted)]">Type:</span>
            <span>{selectedItem.type}</span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-0.5">
            <span className="text-[var(--text-muted)]">Target Part:</span>
            <span className="font-mono">{selectedItem.target}</span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-0.5">
            <span className="text-[var(--text-muted)]">Location:</span>
            <span className="truncate max-w-[130px] font-mono text-[10px]" title={selectedItem.path}>
              {selectedItem.path}
            </span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-0.5">
            <span className="text-[var(--text-muted)]">Top Module:</span>
            <span className={selectedItem.isTop ? "font-bold text-emerald-600" : ""}>
              {selectedItem.isTop ? "Yes (Active)" : "No"}
            </span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-0.5">
            <span className="text-[var(--text-muted)]">Library:</span>
            <span className="font-mono">xil_defaultlib</span>
          </div>
        </div>
      </div>
    </div>
  );
};
