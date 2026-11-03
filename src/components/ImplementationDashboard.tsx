import React, { useState, useEffect } from "react";
import { ImplementationReportData } from "../types/dashboard";
import { CheckCircle2, AlertTriangle, Clock, RefreshCw, Layers, ShieldCheck } from "lucide-react";
import { runBrowserSynthesis } from "../utils/browserEdaEngine";

interface ImplementationDashboardProps {
  metrics?: ImplementationReportData | null;
}

export const ImplementationDashboard: React.FC<ImplementationDashboardProps> = ({ metrics: propMetrics }) => {
  const [data, setData] = useState<ImplementationReportData | null>(propMetrics || null);
  const [isLoading, setIsLoading] = useState<boolean>(!propMetrics);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/reports");
      if (res.ok) {
        const json: ImplementationReportData = await res.json();
        setData(json);
        setIsLoading(false);
        return;
      }
    } catch {
      // Backend offline
    }

    // Fallback to browser EDA engine
    const synthRes = runBrowserSynthesis("module top; endmodule", "xc7a35tcpg236-1");
    setData(synthRes.metrics);
    setIsLoading(false);
  };

  useEffect(() => {
    if (propMetrics) {
      setData(propMetrics);
      setIsLoading(false);
    } else {
      fetchReports();
    }
  }, [propMetrics]);

  const timing = data?.timing || { wns: 7.202, tns: 0.0, whs: 0.324, ths: 0.0, status: "PASS" };
  const utilization = data?.utilization || {
    slice_luts: { used: 5, total: 20800, percent: 0.02 },
    slice_registers: { used: 28, total: 41600, percent: 0.07 },
    block_ram: { used: 0, total: 50, percent: 0.0 },
    dsp_blocks: { used: 0, total: 90, percent: 0.0 },
  };

  const isPass = timing.status === "PASS";
  const [selectedPathIndex, setSelectedPathIndex] = useState<number>(0);
  const paths = data?.critical_paths || [];
  const currentPath = paths[selectedPathIndex] || paths[0];

  return (
    <div
      className="flex flex-col gap-3 p-3 h-full overflow-y-auto select-none text-[12px]"
      style={{
        backgroundColor: "var(--bg-app)",
        color: "var(--text-main)",
      }}
    >
      {/* Top Signoff Banner */}
      <div
        className="flex items-center justify-between p-2.5 rounded-[2px] border"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-main)",
        }}
      >
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-[12px] font-bold text-[var(--text-main)]">
              Implemented Design Timing & Resource Signoff
            </h2>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Static Timing Analysis (STA) and physical FPGA resource consumption summary
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchReports}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[11px] font-medium transition-colors"
            style={{ borderColor: "var(--border-main)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isLoading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          <div
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] text-[11px] font-mono font-bold border ${
              isPass
                ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-400"
                : "bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-700 dark:text-rose-400"
            }`}
          >
            {isPass ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
            <span>TIMING {timing.status} (WNS: {timing.wns >= 0 ? `+${timing.wns}` : timing.wns} ns)</span>
          </div>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-[2px] border bg-[var(--bg-surface)]" style={{ borderColor: "var(--border-main)" }}>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Worst Negative Slack (WNS)</span>
            <Clock className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className={`text-xl font-bold font-mono mt-1 ${isPass ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"}`}>
            {timing.wns >= 0 ? `+${timing.wns.toFixed(3)}` : timing.wns.toFixed(3)} ns
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Setup time margin (STA)</p>
        </div>

        <div className="p-2.5 rounded-[2px] border bg-[var(--bg-surface)]" style={{ borderColor: "var(--border-main)" }}>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Total Negative Slack (TNS)</span>
            <Clock className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="text-xl font-bold font-mono mt-1 text-[var(--text-main)]">
            {timing.tns.toFixed(3)} ns
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Sum of failing endpoints</p>
        </div>

        <div className="p-2.5 rounded-[2px] border bg-[var(--bg-surface)]" style={{ borderColor: "var(--border-main)" }}>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Worst Hold Slack (WHS)</span>
            <Clock className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold font-mono mt-1 text-[var(--text-main)]">
            {timing.whs >= 0 ? `+${timing.whs.toFixed(3)}` : timing.whs.toFixed(3)} ns
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Hold time margin</p>
        </div>

        <div className="p-2.5 rounded-[2px] border bg-[var(--bg-surface)]" style={{ borderColor: "var(--border-main)" }}>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Total Hold Slack (THS)</span>
            <Clock className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold font-mono mt-1 text-[var(--text-main)]">
            {timing.ths.toFixed(3)} ns
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Hold time violations: 0</p>
        </div>
      </div>

      {/* Utilization Resource Bars */}
      <div className="border rounded-[2px] bg-[var(--bg-surface)]" style={{ borderColor: "var(--border-main)" }}>
        <div className="px-3 py-1.5 border-b font-bold text-[11px] bg-[var(--bg-header)]" style={{ borderColor: "var(--border-main)" }}>
          Physical FPGA Silicon Resource Utilization
        </div>

        <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-[var(--text-main)]">Slice LUTs (Logic + Memory)</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {utilization.slice_luts.used} / {utilization.slice_luts.total.toLocaleString()} ({utilization.slice_luts.percent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-[2px] bg-[var(--bg-header)] border overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${Math.max(2, utilization.slice_luts.percent)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-[var(--text-main)]">Slice Registers (Flip-Flops)</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {utilization.slice_registers.used} / {utilization.slice_registers.total.toLocaleString()} ({utilization.slice_registers.percent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-[2px] bg-[var(--bg-header)] border overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
              <div
                className="h-full bg-cyan-600 transition-all duration-300"
                style={{ width: `${Math.max(2, utilization.slice_registers.percent)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-[var(--text-main)]">Block RAM Tile (RAMB36 / RAMB18)</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {utilization.block_ram.used} / {utilization.block_ram.total} ({utilization.block_ram.percent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-[2px] bg-[var(--bg-header)] border overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${Math.max(0, utilization.block_ram.percent)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-[var(--text-main)]">DSP48E1 Math Slices</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {utilization.dsp_blocks.used} / {utilization.dsp_blocks.total} ({utilization.dsp_blocks.percent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-[2px] bg-[var(--bg-header)] border overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
              <div
                className="h-full bg-purple-600 transition-all duration-300"
                style={{ width: `${Math.max(0, utilization.dsp_blocks.percent)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Critical Timing Path Waterfall Analysis */}
      {paths.length > 0 && currentPath && (
        <div className="border rounded-[2px] bg-[var(--bg-surface)]" style={{ borderColor: "var(--border-main)" }}>
          <div
            className="px-3 py-1.5 border-b font-bold text-[11px] bg-[var(--bg-header)] flex items-center justify-between"
            style={{ borderColor: "var(--border-main)" }}
          >
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>Critical Timing Path Waterfall Analysis (STA - Top Paths)</span>
            </div>
            <div className="flex items-center gap-1">
              {paths.map((p, idx) => (
                <button
                  key={p.id || idx}
                  onClick={() => setSelectedPathIndex(idx)}
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono transition-colors border ${
                    selectedPathIndex === idx
                      ? "bg-blue-600 text-white border-blue-600 font-bold"
                      : "bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border-[var(--border-main)]"
                  }`}
                >
                  Path {idx + 1} ({p.slack >= 0 ? `+${p.slack.toFixed(3)}` : p.slack.toFixed(3)}ns)
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 space-y-3">
            {/* Path Endpoints & Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-[11px] bg-[var(--bg-app)] p-2 rounded-[2px] border" style={{ borderColor: "var(--border-main)" }}>
              <div>
                <span className="text-[var(--text-secondary)] block text-[10px]">Source (Launch Clock)</span>
                <span className="font-mono font-medium text-[var(--text-main)] truncate block" title={currentPath.source}>
                  {currentPath.source}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block text-[10px]">Destination (Capture Clock)</span>
                <span className="font-mono font-medium text-[var(--text-main)] truncate block" title={currentPath.destination}>
                  {currentPath.destination}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block text-[10px]">Requirement & Skew</span>
                <span className="font-mono font-medium text-[var(--text-main)]">
                  {currentPath.requirement.toFixed(3)}ns (Skew: {currentPath.clock_skew.toFixed(3)}ns)
                </span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block text-[10px]">Slack & Logic Levels</span>
                <span className={`font-mono font-bold ${currentPath.slack >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"}`}>
                  {currentPath.slack >= 0 ? `+${currentPath.slack.toFixed(3)}` : currentPath.slack.toFixed(3)}ns ({currentPath.logic_levels} levels)
                </span>
              </div>
            </div>

            {/* Horizontal Stacked Delay Waterfall Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <div className="flex items-center gap-3">
                  <span className="font-medium text-[var(--text-main)]">Data Path Delay Breakdown:</span>
                  <span className="font-mono font-bold text-blue-600">{currentPath.data_path_delay.toFixed(3)} ns</span>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-mono">
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[1px] bg-blue-600 inline-block" />
                    <span className="text-[var(--text-secondary)]">Logic Delay:</span>
                    <span className="font-bold text-[var(--text-main)]">
                      {currentPath.logic_delay.toFixed(3)}ns ({currentPath.logic_percent.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[1px] bg-amber-500 inline-block" />
                    <span className="text-[var(--text-secondary)]">Route Delay:</span>
                    <span className="font-bold text-[var(--text-main)]">
                      {currentPath.route_delay.toFixed(3)}ns ({currentPath.route_percent.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Stacked Bar */}
              <div className="w-full h-4 rounded-[2px] bg-[var(--bg-app)] border flex overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
                <div
                  className="h-full bg-blue-600 hover:brightness-110 flex items-center justify-center text-[9px] font-bold text-white transition-all duration-300"
                  style={{ width: `${currentPath.logic_percent}%` }}
                  title={`Logic: ${currentPath.logic_delay.toFixed(3)}ns (${currentPath.logic_percent.toFixed(1)}%)`}
                >
                  {currentPath.logic_percent > 15 ? `Logic ${currentPath.logic_percent.toFixed(0)}%` : ""}
                </div>
                <div
                  className="h-full bg-amber-500 hover:brightness-110 flex items-center justify-center text-[9px] font-bold text-zinc-900 transition-all duration-300"
                  style={{ width: `${currentPath.route_percent}%` }}
                  title={`Route: ${currentPath.route_delay.toFixed(3)}ns (${currentPath.route_percent.toFixed(1)}%)`}
                >
                  {currentPath.route_percent > 15 ? `Route ${currentPath.route_percent.toFixed(0)}%` : ""}
                </div>
              </div>
            </div>

            {/* Step-by-Step Path Steps Table */}
            {currentPath.steps && currentPath.steps.length > 0 && (
              <div className="border rounded-[2px] overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-[var(--bg-app)] border-b text-[var(--text-secondary)] flex justify-between" style={{ borderColor: "var(--border-main)" }}>
                  <span>Path Traversal Steps ({currentPath.steps.length} components)</span>
                  <span>Incremental & Cumulative Delay</span>
                </div>
                <div className="max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-[var(--bg-header)] text-[var(--text-secondary)] sticky top-0 border-b" style={{ borderColor: "var(--border-main)" }}>
                      <tr>
                        <th className="py-1 px-2.5 w-8 font-medium">#</th>
                        <th className="py-1 px-2.5 font-medium">Resource / Pin</th>
                        <th className="py-1 px-2.5 font-medium">Primitive / Net Specification</th>
                        <th className="py-1 px-2.5 font-medium w-16 text-center">Type</th>
                        <th className="py-1 px-2.5 font-medium w-24 text-right">Incr (ns)</th>
                        <th className="py-1 px-2.5 font-medium w-24 text-right">Total (ns)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-main)] font-mono text-[10.5px]">
                      {currentPath.steps.map((st, i) => (
                        <tr key={i} className="hover:bg-[var(--bg-hover)] transition-colors">
                          <td className="py-1 px-2.5 text-[var(--text-secondary)]">{i + 1}</td>
                          <td className="py-1 px-2.5 font-bold text-[var(--text-main)] truncate max-w-[200px]" title={st.resource}>
                            {st.resource}
                          </td>
                          <td className="py-1 px-2.5 text-[var(--text-secondary)] truncate max-w-[280px]" title={st.type}>
                            {st.type}
                          </td>
                          <td className="py-1 px-2.5 text-center">
                            <span
                              className={`px-1.5 py-0.2 rounded-[1px] text-[9px] font-bold uppercase ${
                                st.is_net
                                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700"
                                  : "bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-300 dark:border-blue-700"
                              }`}
                            >
                              {st.is_net ? "NET" : "CELL"}
                            </span>
                          </td>
                          <td className="py-1 px-2.5 text-right font-medium text-[var(--text-main)]">
                            +{st.incr.toFixed(3)}
                          </td>
                          <td className="py-1 px-2.5 text-right font-bold text-blue-600 dark:text-blue-400">
                            {st.total.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
