import React, { useState } from "react";
import { BoardPreset } from "../../types/boards";
import { X, Settings, Cpu, HardDrive } from "lucide-react";

interface ProjectSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  boards: BoardPreset[];
  currentBoard: BoardPreset;
  onSelectBoard: (boardId: string) => void;
}

export const ProjectSettingsDialog: React.FC<ProjectSettingsDialogProps> = ({
  isOpen,
  onClose,
  boards,
  currentBoard,
  onSelectBoard,
}) => {
  const [boardId, setBoardId] = useState(currentBoard.id);
  const [topModule, setTopModule] = useState("top");

  if (!isOpen) return null;

  const handleApply = () => {
    onSelectBoard(boardId);
    onClose();
  };

  const selectedBoardObj = boards.find((b) => b.id === boardId) || currentBoard;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[12px]">
      <div
        className="w-[560px] rounded-[2px] border shadow-2xl flex flex-col overflow-hidden"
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
            <Settings className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Settings — Project General & Target Device</span>
          </div>
          <button onClick={onClose} className="p-0.5 hover:bg-[var(--bg-hover)] rounded-[2px]">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                Target FPGA Hardware Board:
              </label>
              <select
                value={boardId}
                onChange={(e) => setBoardId(e.target.value)}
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

            <div className="grid grid-cols-2 gap-3 p-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-header)]/40 font-mono text-[11px]">
              <div>
                <span className="text-[var(--text-muted)] block text-[10px]">Silicon Part:</span>
                <span className="font-bold text-[var(--text-main)]">{selectedBoardObj.part}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block text-[10px]">Device Family:</span>
                <span className="text-[var(--text-main)]">Xilinx 7-Series (Artix-7)</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block text-[10px]">SPI Flash Device:</span>
                <span className="text-[var(--text-main)]">{selectedBoardObj.spiFlashPart}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block text-[10px]">IO Voltage / CFGBVS:</span>
                <span className="text-[var(--text-main)]">{selectedBoardObj.cfgbvs} (3.3V)</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                Top-Level Module Identifier:
              </label>
              <input
                type="text"
                value={topModule}
                onChange={(e) => setTopModule(e.target.value)}
                className="w-full px-2 py-1 text-[11px] font-mono border rounded-[2px] bg-[var(--bg-surface)] text-[var(--text-main)]"
                style={{ borderColor: "var(--border-main)" }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                Local Vivado Executable Path:
              </label>
              <input
                type="text"
                disabled
                value="D:\\Vivado\\2023.2\\bin\\vivado.bat"
                className="w-full px-2 py-1 text-[11px] font-mono border rounded-[2px] bg-[var(--bg-header)] text-[var(--text-secondary)] opacity-80"
                style={{ borderColor: "var(--border-main)" }}
              />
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
            onClick={handleApply}
            className="px-4 py-1 rounded-[2px] bg-blue-600 hover:bg-blue-700 text-white font-medium text-[11px] transition-colors"
          >
            Apply & OK
          </button>
        </div>
      </div>
    </div>
  );
};
