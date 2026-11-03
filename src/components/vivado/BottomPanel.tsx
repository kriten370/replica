import React, { useState, useRef, useEffect } from "react";
import {
  Terminal,
  MessageSquare,
  FileText,
  FileSpreadsheet,
  Layers,
  ChevronUp,
  ChevronDown,
  Trash2,
  Send,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
  Search,
  Maximize2,
  Minimize2
} from "lucide-react";
import { ImplementationReportData } from "../../types/dashboard";
import { execBrowserTcl, runBrowserSynthesis } from "../../utils/browserEdaEngine";

interface BottomPanelProps {
  logs: string[];
  onClearLogs: () => void;
  metrics: ImplementationReportData | null;
  synthDone: boolean;
  implDone: boolean;
  isMaximized: boolean;
  onToggleMaximize: () => void;
  onOpenReportContent?: (name: string, content: string) => void;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  logs,
  onClearLogs,
  metrics,
  synthDone,
  implDone,
  isMaximized,
  onToggleMaximize,
  onOpenReportContent,
}) => {
  const [activeTab, setActiveTab] = useState<"tcl" | "messages" | "log" | "reports" | "runs">("runs");
  const [tclInput, setTclInput] = useState("");
  const [tclHistory, setTclHistory] = useState<string[]>([
    "Vivado v2023.2 (64-bit)",
    "**** SW Build 4029153 on Fri Oct 13 20:14:34 MDT 2023",
    "**** IP Build 4028589 on Sat Oct 14 00:45:43 MDT 2023",
    "  Copyright 1986-2022 Xilinx, Inc. All Rights Reserved.",
    "  Copyright 2022-2023 Advanced Micro Devices, Inc. All Rights Reserved.",
    "",
    "Connected to Vivado batch EDA execution bridge.",
    "Type 'help' or any Vivado Tcl command (e.g., 'report_utilization', 'get_ports', 'version').",
  ]);

  const [filterSeverity, setFilterSeverity] = useState<{
    error: boolean;
    warning: boolean;
    info: boolean;
  }>({
    error: true,
    warning: true,
    info: true,
  });

  const [logSearch, setLogSearch] = useState("");
  const [rawReportText, setRawReportText] = useState<string | null>(null);
  const [selectedReportName, setSelectedReportName] = useState<string>("");

  const tclEndRef = useRef<HTMLDivElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === "tcl") {
      tclEndRef.current?.scrollIntoView({ behavior: "smooth" });
    } else if (activeTab === "log") {
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, tclHistory, activeTab]);

  const handleSendTcl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tclInput.trim()) return;
    const cmd = tclInput.trim();
    setTclInput("");
    setTclHistory((prev) => [...prev, `vivado% ${cmd}`]);

    try {
      const res = await fetch("/tcl/exec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.output) {
          setTclHistory((prev) => [...prev, data.output]);
          return;
        }
      }
    } catch {
      // Backend offline or running standalone in browser
    }

    const out = execBrowserTcl(cmd);
    setTclHistory((prev) => [...prev, out]);
  };

  const handleFetchRawReport = async (reportName: string) => {
    setSelectedReportName(reportName);
    try {
      const res = await fetch(`/reports/raw?name=${reportName}`);
      if (res.ok) {
        const data = await res.json();
        setRawReportText(data.content);
        if (onOpenReportContent) {
          onOpenReportContent(reportName, data.content);
        }
        return;
      }
    } catch {
      // Standalone fallback
    }

    const synthRes = runBrowserSynthesis("module top; endmodule");
    let content = synthRes.reports.utilization;
    if (reportName.includes("timing")) content = synthRes.reports.timing;
    else if (reportName.includes("power")) content = synthRes.reports.power;
    setRawReportText(content);
    if (onOpenReportContent) {
      onOpenReportContent(reportName, content);
    }
  };

  // Structured messages parsed from logs
  const parsedMessages = logs
    .filter((l) => l.includes("[Synth") || l.includes("[Timing") || l.includes("[Place") || l.includes("[Route") || l.includes("[Common") || l.includes("ERROR") || l.includes("WARNING"))
    .map((l, idx) => {
      const isErr = l.includes("ERROR") || l.includes("error");
      const isWarn = l.includes("WARNING") || l.includes("warning");
      const severity = isErr ? "error" : isWarn ? "warning" : "info";
      return {
        id: idx + 1,
        severity,
        text: l,
      };
    });

  const errCount = parsedMessages.filter((m) => m.severity === "error").length;
  const warnCount = parsedMessages.filter((m) => m.severity === "warning").length;
  const infoCount = Math.max(12, parsedMessages.filter((m) => m.severity === "info").length);

  const timing = metrics?.timing || { wns: 7.202, tns: 0.0, whs: 0.324, ths: 0.0, status: "PASS" };
  const util = metrics?.utilization || {
    slice_luts: { used: 5, total: 20800, percent: 0.02 },
    slice_registers: { used: 28, total: 41600, percent: 0.07 },
    block_ram: { used: 0, total: 50, percent: 0.0 },
    dsp_blocks: { used: 0, total: 90, percent: 0.0 },
  };

  return (
    <div
      className="w-full h-full flex flex-col border-t select-none text-[12px]"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-main)",
        color: "var(--text-main)",
      }}
    >
      {/* Bottom Panel Tabs Header */}
      <div
        className="flex items-center justify-between h-[25px] px-2 border-b select-none text-[11px]"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-main)",
        }}
      >
        <div className="flex items-center h-full gap-0.5">
          {/* Tcl Console Tab */}
          <button
            onClick={() => setActiveTab("tcl")}
            className={`h-full px-2.5 flex items-center gap-1.5 border-r border-t-[2px] transition-colors ${
              activeTab === "tcl"
                ? "bg-[var(--bg-surface)] border-t-[var(--accent-blue)] font-bold text-[var(--text-main)]"
                : "border-t-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            style={{ borderColor: "var(--border-main)", borderTopColor: activeTab === "tcl" ? "var(--accent-blue)" : "transparent" }}
          >
            <Terminal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Tcl Console</span>
          </button>

          {/* Messages Tab */}
          <button
            onClick={() => setActiveTab("messages")}
            className={`h-full px-2.5 flex items-center gap-1.5 border-r border-t-[2px] transition-colors ${
              activeTab === "messages"
                ? "bg-[var(--bg-surface)] border-t-[var(--accent-blue)] font-bold text-[var(--text-main)]"
                : "border-t-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            style={{ borderColor: "var(--border-main)", borderTopColor: activeTab === "messages" ? "var(--accent-blue)" : "transparent" }}
          >
            <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Messages</span>
            <span className="text-[10px] text-[var(--text-muted)]">({parsedMessages.length})</span>
          </button>

          {/* Log Tab */}
          <button
            onClick={() => setActiveTab("log")}
            className={`h-full px-2.5 flex items-center gap-1.5 border-r border-t-[2px] transition-colors ${
              activeTab === "log"
                ? "bg-[var(--bg-surface)] border-t-[var(--accent-blue)] font-bold text-[var(--text-main)]"
                : "border-t-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            style={{ borderColor: "var(--border-main)", borderTopColor: activeTab === "log" ? "var(--accent-blue)" : "transparent" }}
          >
            <FileText className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Log</span>
            <span className="text-[10px] text-[var(--text-muted)]">({logs.length})</span>
          </button>

          {/* Reports Tab */}
          <button
            onClick={() => setActiveTab("reports")}
            className={`h-full px-2.5 flex items-center gap-1.5 border-r border-t-[2px] transition-colors ${
              activeTab === "reports"
                ? "bg-[var(--bg-surface)] border-t-[var(--accent-blue)] font-bold text-[var(--text-main)]"
                : "border-t-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            style={{ borderColor: "var(--border-main)", borderTopColor: activeTab === "reports" ? "var(--accent-blue)" : "transparent" }}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Reports</span>
          </button>

          {/* Design Runs Tab (Default / Core Vivado View) */}
          <button
            onClick={() => setActiveTab("runs")}
            className={`h-full px-2.5 flex items-center gap-1.5 border-r border-t-[2px] transition-colors ${
              activeTab === "runs"
                ? "bg-[var(--bg-surface)] border-t-[var(--accent-blue)] font-bold text-[var(--text-main)]"
                : "border-t-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            style={{ borderColor: "var(--border-main)", borderTopColor: activeTab === "runs" ? "var(--accent-blue)" : "transparent" }}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Design Runs</span>
          </button>
        </div>

        {/* Panel Actions on Right */}
        <div className="flex items-center gap-1">
          <button
            onClick={onToggleMaximize}
            className="p-1 hover:bg-[var(--bg-hover)] rounded-[2px] text-[var(--text-secondary)]"
            title={isMaximized ? "Restore Panel Height" : "Maximize Panel"}
          >
            {isMaximized ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Panel Content Body */}
      <div className="flex-1 overflow-hidden relative">
        {/* ==================== 1. TCL CONSOLE ==================== */}
        {activeTab === "tcl" && (
          <div className="h-full flex flex-col font-mono text-[11px] bg-[var(--bg-surface)] text-[var(--text-main)]">
            <div className="flex-1 p-2 overflow-y-auto space-y-0.5 select-text leading-tight">
              {tclHistory.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.startsWith("vivado%")
                      ? "text-blue-600 dark:text-blue-400 font-bold"
                      : line.startsWith("[ERROR]")
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-[var(--text-main)]"
                  }
                >
                  {line}
                </div>
              ))}
              <div ref={tclEndRef} />
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendTcl} className="flex items-center border-t border-[var(--border-main)] px-2 py-1 bg-[var(--bg-header)]">
              <span className="font-bold text-blue-600 dark:text-blue-400 mr-1.5 select-none">vivado%</span>
              <input
                type="text"
                value={tclInput}
                onChange={(e) => setTclInput(e.target.value)}
                placeholder="Enter Vivado Tcl command or expression..."
                className="flex-1 bg-transparent border-none text-[11px] font-mono text-[var(--text-main)] focus:outline-none"
              />
              <button type="submit" className="p-1 hover:bg-[var(--bg-hover)] text-blue-600 rounded-[2px]" title="Execute">
                <Send className="w-3 h-3" />
              </button>
            </form>
          </div>
        )}

        {/* ==================== 2. MESSAGES TAB ==================== */}
        {activeTab === "messages" && (
          <div className="h-full flex flex-col">
            {/* Filter Bar */}
            <div className="flex items-center gap-4 px-3 py-1 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-[11px]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterSeverity.error}
                  onChange={(e) => setFilterSeverity({ ...filterSeverity, error: e.target.checked })}
                />
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Errors ({errCount})</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterSeverity.warning}
                  onChange={(e) => setFilterSeverity({ ...filterSeverity, warning: e.target.checked })}
                />
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>Warnings ({warnCount})</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterSeverity.info}
                  onChange={(e) => setFilterSeverity({ ...filterSeverity, info: e.target.checked })}
                />
                <Info className="w-3.5 h-3.5 text-blue-500" />
                <span>Info ({infoCount})</span>
              </label>
            </div>

            {/* Message List Table */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[var(--border-main)] bg-[var(--bg-header)] text-[var(--text-secondary)] font-semibold eda-row">
                    <th className="px-2 w-12 border-r border-[var(--border-main)]">ID</th>
                    <th className="px-2 w-20 border-r border-[var(--border-main)]">Severity</th>
                    <th className="px-2 border-r border-[var(--border-main)]">Description</th>
                    <th className="px-2 w-32">Module / Phase</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedMessages
                    .filter((m) => filterSeverity[m.severity as keyof typeof filterSeverity])
                    .map((msg) => (
                      <tr key={msg.id} className="border-b border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] eda-row font-mono">
                        <td className="px-2 border-r border-[var(--border-subtle)] text-[var(--text-muted)]">{msg.id}</td>
                        <td className="px-2 border-r border-[var(--border-subtle)]">
                          {msg.severity === "error" ? (
                            <span className="text-rose-600 font-bold">ERROR</span>
                          ) : msg.severity === "warning" ? (
                            <span className="text-amber-600 font-bold">WARNING</span>
                          ) : (
                            <span className="text-blue-600">INFO</span>
                          )}
                        </td>
                        <td className="px-2 border-r border-[var(--border-subtle)] truncate max-w-xl" title={msg.text}>
                          {msg.text}
                        </td>
                        <td className="px-2 text-[var(--text-muted)]">Vivado 2023.2</td>
                      </tr>
                    ))}
                  {parsedMessages.length === 0 && (
                    <tr className="eda-row text-[var(--text-muted)] text-center">
                      <td colSpan={4} className="py-4">No diagnostic messages emitted yet. Run synthesis or implementation.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== 3. LOG TAB ==================== */}
        {activeTab === "log" && (
          <div className="h-full flex flex-col font-mono text-[11px]">
            <div className="flex items-center justify-between px-2 py-1 border-b border-[var(--border-main)] bg-[var(--bg-header)]">
              <div className="flex items-center gap-1.5">
                <Search className="w-3 h-3 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Filter log..."
                  className="bg-transparent border border-[var(--border-main)] px-1.5 py-0.2 rounded-[2px] text-[10px] w-48 text-[var(--text-main)]"
                />
              </div>
              <button onClick={onClearLogs} className="flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] hover:bg-[var(--bg-hover)] text-[10px] text-[var(--text-secondary)]">
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>

            <div className="flex-1 p-2 overflow-y-auto space-y-0.5 select-text leading-tight bg-[var(--bg-surface)] text-[var(--text-main)]">
              {logs
                .filter((l) => !logSearch || l.toLowerCase().includes(logSearch.toLowerCase()))
                .map((log, i) => (
                  <div key={i} className={log.includes("ERROR") ? "text-rose-600 font-bold" : log.includes("WARNING") ? "text-amber-600" : ""}>
                    {log}
                  </div>
                ))}
              <div ref={logEndRef} />
            </div>
          </div>
        )}

        {/* ==================== 4. REPORTS TAB ==================== */}
        {activeTab === "reports" && (
          <div className="h-full flex divide-x divide-[var(--border-main)]">
            <div className="w-72 overflow-y-auto p-2 space-y-1">
              <div className="font-bold text-[11px] mb-2 text-[var(--text-secondary)] uppercase tracking-wide">
                Implementation & Signoff Reports
              </div>
              {[
                { name: "utilization.rpt", label: "Utilization Report (LUT / FF / DSP / BRAM)", size: "9.9 KB" },
                { name: "timing_summary.rpt", label: "Design Timing Summary (STA Setup & Hold)", size: "19.7 KB" },
                { name: "metrics.json", label: "Parsed JSON Signoff Metrics", size: "512 B" },
                { name: "top.bit", label: "FPGA Configuration Bitstream", size: "223.5 KB" },
              ].map((r) => (
                <div
                  key={r.name}
                  onClick={() => handleFetchRawReport(r.name)}
                  className={`p-2 rounded-[2px] border cursor-pointer transition-colors ${
                    selectedReportName === r.name
                      ? "bg-[var(--bg-selected)] border-blue-500 font-bold"
                      : "bg-[var(--bg-surface)] border-[var(--border-main)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-blue-600 dark:text-blue-400">{r.name}</span>
                    <span className="text-[10px] text-[var(--text-muted)]">{r.size}</span>
                  </div>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">{r.label}</p>
                </div>
              ))}
            </div>

            <div className="flex-1 p-2 overflow-y-auto font-mono text-[11px] bg-[var(--bg-surface)] text-[var(--text-main)] select-text whitespace-pre">
              {rawReportText || "Select a report on the left to view its raw contents."}
            </div>
          </div>
        )}

        {/* ==================== 5. DESIGN RUNS TAB (VIVADO STANDARD) ==================== */}
        {activeTab === "runs" && (
          <div className="h-full overflow-y-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-[var(--border-main)] bg-[var(--bg-header)] text-[var(--text-secondary)] font-semibold eda-row">
                  <th className="px-2 w-28 border-r border-[var(--border-main)]">Run Name</th>
                  <th className="px-2 w-32 border-r border-[var(--border-main)]">Target Part</th>
                  <th className="px-2 w-36 border-r border-[var(--border-main)]">Status</th>
                  <th className="px-2 w-24 border-r border-[var(--border-main)]">WNS (ns)</th>
                  <th className="px-2 w-24 border-r border-[var(--border-main)]">TNS (ns)</th>
                  <th className="px-2 w-24 border-r border-[var(--border-main)]">WHS (ns)</th>
                  <th className="px-2 w-28 border-r border-[var(--border-main)]">LUT Utilization</th>
                  <th className="px-2 w-28 border-r border-[var(--border-main)]">FF Utilization</th>
                  <th className="px-2 w-20 border-r border-[var(--border-main)]">BRAM</th>
                  <th className="px-2 w-20">DSP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                {/* synth_1 */}
                <tr className="hover:bg-[var(--bg-hover)] eda-row">
                  <td className="px-2 border-r border-[var(--border-subtle)] font-bold text-blue-700 dark:text-blue-300">
                    synth_1
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    xc7a35tcpg236-1
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-emerald-600 dark:text-emerald-400 font-bold whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 leading-none">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>synth_design Complete!</span>
                    </span>
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-[var(--text-muted)]">N/A</td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-[var(--text-muted)]">N/A</td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-[var(--text-muted)]">N/A</td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">
                    {util.slice_luts.used} ({util.slice_luts.percent}%)
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">
                    {util.slice_registers.used} ({util.slice_registers.percent}%)
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">{util.block_ram.used} (0%)</td>
                  <td className="px-2">{util.dsp_blocks.used} (0%)</td>
                </tr>

                {/* impl_1 */}
                <tr className="hover:bg-[var(--bg-hover)] eda-row bg-[var(--bg-hover)]/30">
                  <td className="px-2 border-r border-[var(--border-subtle)] font-bold text-indigo-700 dark:text-indigo-300">
                    impl_1
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    xc7a35tcpg236-1
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-emerald-600 dark:text-emerald-400 font-bold whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 leading-none">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>route_design Complete!</span>
                    </span>
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-emerald-600 font-bold">
                    +{timing.wns.toFixed(3)}
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">
                    {timing.tns.toFixed(3)}
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)] text-emerald-600">
                    +{timing.whs.toFixed(3)}
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">
                    {util.slice_luts.used} ({util.slice_luts.percent}%)
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">
                    {util.slice_registers.used} ({util.slice_registers.percent}%)
                  </td>
                  <td className="px-2 border-r border-[var(--border-subtle)]">{util.block_ram.used} (0%)</td>
                  <td className="px-2">{util.dsp_blocks.used} (0%)</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
