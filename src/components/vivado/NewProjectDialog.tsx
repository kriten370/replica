import React, { useState } from "react";
import templatesData from "../../data/templates/templates.json";
import { BoardPreset } from "../../types/boards";
import { X, FolderPlus, Cpu, FileCode2, Check } from "lucide-react";

interface NewProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (templateId: string, boardId: string) => void;
  boards: BoardPreset[];
  currentBoardId: string;
}

export const NewProjectDialog: React.FC<NewProjectDialogProps> = ({
  isOpen,
  onClose,
  onSelectTemplate,
  boards,
  currentBoardId,
}) => {
  const [selectedTpl, setSelectedTpl] = useState(templatesData.templates[0].id);
  const [selectedBoard, setSelectedBoard] = useState(currentBoardId);
  const [projectName, setProjectName] = useState("project_blinky_basys3");

  if (!isOpen) return null;

  const handleFinish = () => {
    onSelectTemplate(selectedTpl, selectedBoard);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[12px]">
      <div
        className="w-[620px] rounded-[2px] border shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-main)",
          color: "var(--text-main)",
        }}
      >
        {/* Title Bar */}
        <div
          className="flex items-center justify-between px-3 py-1.5 border-b font-bold text-[12px]"
          style={{
            backgroundColor: "var(--bg-header)",
            borderColor: "var(--border-main)",
          }}
        >
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>New Project — Select Example Design Template</span>
          </div>
          <button onClick={onClose} className="p-0.5 hover:bg-[var(--bg-hover)] rounded-[2px]">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 flex flex-col gap-4">
          {/* Project Name and Target Board */}
          <div className="grid grid-cols-2 gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                Project Name:
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full px-2 py-1 text-[11px] font-mono border rounded-[2px] bg-[var(--bg-surface)] text-[var(--text-main)]"
                style={{ borderColor: "var(--border-main)" }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                Target FPGA Board:
              </label>
              <select
                value={selectedBoard}
                onChange={(e) => setSelectedBoard(e.target.value)}
                className="w-full px-2 py-1 text-[11px] border rounded-[2px] bg-[var(--bg-surface)] text-[var(--text-main)]"
                style={{ borderColor: "var(--border-main)" }}
              >
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.part})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Example Designs List */}
          <div>
            <span className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
              Available Example Designs (Vivado 2023.2 Compatible)
            </span>
            <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
              {templatesData.templates.map((tpl) => {
                const isSelected = selectedTpl === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => setSelectedTpl(tpl.id)}
                    className={`p-2.5 rounded-[2px] border cursor-pointer transition-colors flex items-start gap-2.5 ${
                      isSelected
                        ? "bg-[var(--bg-selected)] border-blue-500 font-medium"
                        : "border-[var(--border-main)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11.5px] text-[var(--text-main)]">{tpl.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                      </div>
                      <p className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">{tpl.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Action Buttons */}
        <div
          className="flex items-center justify-end gap-2 px-3 py-2 border-t"
          style={{
            backgroundColor: "var(--bg-header)",
            borderColor: "var(--border-main)",
          }}
        >
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-[2px] border text-[11px] hover:bg-[var(--bg-hover)] transition-colors"
            style={{ borderColor: "var(--border-main)" }}
          >
            Cancel
          </button>
          <button
            onClick={handleFinish}
            className="px-4 py-1 rounded-[2px] bg-blue-600 hover:bg-blue-700 text-white font-medium text-[11px] transition-colors"
          >
            Create Project
          </button>
        </div>
      </div>
    </div>
  );
};
