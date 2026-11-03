import React, { useState, useEffect } from "react";
import { parseVcdContent } from "../utils/vcdParser";
import { Activity, ZoomIn, ZoomOut, Play, Clock, Search, RefreshCw, Loader2 } from "lucide-react";

import { runBrowserSimulation } from "../utils/browserEdaEngine";

export const WaveformViewer: React.FC = () => {
  const [vcdText, setVcdText] = useState<string>("");
  const [cursorTime, setCursorTime] = useState<number>(20);
  const [zoomScale, setZoomScale] = useState<number>(10);
  const [radix, setRadix] = useState<"hex" | "bin">("hex");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>("");

  const loadWaveform = async () => {
    try {
      const res = await fetch("/simulation/waveform");
      if (res.ok) {
        const data = await res.json();
        if (data.content && data.content.trim().length > 0) {
          setVcdText(data.content);
          setStatusMsg("Loaded real Vivado xsim VCD waveform");
          return;
        }
      }
    } catch {
      // Standalone web or backend offline
    }

    // Client-side simulation fallback
    const vcd = runBrowserSimulation("top_tb");
    setVcdText(vcd);
    setStatusMsg("In-Browser Simulator Active (xsim compatible)");
  };

  useEffect(() => {
    loadWaveform();
  }, []);

  const handleRunSimulation = async () => {
    setIsRunning(true);
    setStatusMsg("Running simulation...");
    try {
      const res = await fetch("/simulation/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ engine: "vivado", top_tb: "top_tb" }),
      });
      if (res.ok) {
        setStatusMsg("Simulation completed successfully! Reloading waveform...");
        await loadWaveform();
        setIsRunning(false);
        return;
      }
    } catch {
      // Fallback
    }

    // In-browser simulation execution
    setTimeout(() => {
      const vcd = runBrowserSimulation("top_tb");
      setVcdText(vcd);
      setStatusMsg("Client-Side Simulation Complete (xsim vcd generated)");
      setIsRunning(false);
    }, 400);
  };

  const vcdData = parseVcdContent(vcdText);

  const formatBusValue = (val: string, width: number) => {
    if (!val) return "0";
    if (radix === "bin") return val;
    try {
      const num = parseInt(val, 2);
      return isNaN(num) ? val : "0x" + num.toString(16).toUpperCase();
    } catch {
      return val;
    }
  };

  return (
    <div
      className="flex flex-col h-full overflow-hidden select-none text-[12px]"
      style={{
        backgroundColor: "var(--bg-surface)",
        color: "var(--text-main)",
      }}
    >
      {/* Waveform Toolbar */}
      <div
        className="flex items-center justify-between px-3 py-1.5 border-b"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-main)",
        }}
      >
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <h2 className="text-[12px] font-bold text-[var(--text-main)]">
            Behavioral Simulation Waveforms (xsim / VCD)
          </h2>
          {statusMsg && (
            <span className="text-[11px] font-mono text-[var(--text-secondary)] ml-2">
              [{statusMsg}]
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <button
            onClick={handleRunSimulation}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors disabled:opacity-50"
          >
            {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-white" />}
            <span>Run Simulation (xsim)</span>
          </button>

          <div className="w-[1px] h-3.5 bg-[var(--border-main)] mx-1" />

          {/* Radix Toggle */}
          <div className="flex items-center border rounded-[2px] overflow-hidden" style={{ borderColor: "var(--border-main)" }}>
            <button
              onClick={() => setRadix("hex")}
              className={`px-2 py-0.5 font-mono ${radix === "hex" ? "bg-[var(--bg-selected)] font-bold text-blue-600" : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"}`}
            >
              HEX
            </button>
            <button
              onClick={() => setRadix("bin")}
              className={`px-2 py-0.5 font-mono ${radix === "bin" ? "bg-[var(--bg-selected)] font-bold text-blue-600" : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"}`}
            >
              BIN
            </button>
          </div>

          {/* Zoom */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setZoomScale((z) => Math.max(2, z - 2))}
              className="p-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
              style={{ borderColor: "var(--border-main)" }}
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10.5px] font-mono text-[var(--text-secondary)] px-1">{zoomScale}x</span>
            <button
              onClick={() => setZoomScale((z) => Math.min(40, z + 2))}
              className="p-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
              style={{ borderColor: "var(--border-main)" }}
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Waveform Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Signals List */}
        <div
          className="w-56 border-r flex flex-col shrink-0"
          style={{
            borderColor: "var(--border-main)",
            backgroundColor: "var(--bg-nav)",
          }}
        >
          <div className="px-3 py-1 font-bold text-[11px] border-b" style={{ borderColor: "var(--border-main)", backgroundColor: "var(--bg-header)" }}>
            Signal Name
          </div>
          <div className="flex-1 overflow-y-auto">
            {vcdData.signals.map((sig) => (
              <div
                key={sig.id}
                className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] font-mono text-[11px]"
              >
                <span className="truncate text-[var(--text-main)] font-semibold" title={sig.name}>
                  {sig.name}
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-normal">
                  {sig.width > 1 ? `[${sig.width - 1}:0]` : "wire"}
                </span>
              </div>
            ))}
            {vcdData.signals.length === 0 && (
              <div className="p-3 text-center text-[var(--text-muted)] text-[11px]">
                No signals found. Run simulation to generate VCD.
              </div>
            )}
          </div>
        </div>

        {/* Right Waveform Canvas Area */}
        <div className="flex-1 flex flex-col overflow-x-auto bg-[var(--bg-surface)] relative">
          {/* Time Ruler */}
          <div className="h-6 border-b flex items-center relative font-mono text-[10px] text-[var(--text-muted)] bg-[var(--bg-header)] select-none shrink-0" style={{ borderColor: "var(--border-main)" }}>
            {Array.from({ length: 40 }).map((_, idx) => {
              const t = idx * 10;
              return (
                <div
                  key={t}
                  className="absolute flex flex-col items-center border-l border-[var(--border-main)] h-full"
                  style={{ left: `${t * zoomScale}px` }}
                >
                  <span className="px-1">{t}ns</span>
                </div>
              );
            })}
          </div>

          {/* Signal Waveform Lanes */}
          <div className="flex-1 overflow-y-auto relative">
            {/* Draggable cursor marker line */}
            <div
              className="absolute top-0 bottom-0 w-[1.5px] bg-amber-500 z-10 pointer-events-none"
              style={{ left: `${cursorTime * zoomScale}px` }}
            >
              <div className="bg-amber-500 text-black text-[9px] font-mono px-1 rounded-b font-bold">
                {cursorTime}ns
              </div>
            </div>

            {vcdData.signals.map((sig) => {
              const isBus = sig.width > 1;
              return (
                <div
                  key={sig.id}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = e.clientX - rect.left;
                    setCursorTime(Math.max(0, Math.round(clickX / zoomScale)));
                  }}
                  className="h-8 border-b border-[var(--border-subtle)] relative flex items-center hover:bg-[var(--bg-hover)] cursor-crosshair"
                >
                  {/* Digital Line or Bus */}
                  <svg className="w-full h-full absolute inset-0 pointer-events-none">
                    {isBus ? (
                      // Render bus hexagons / rectangles
                      sig.changes.map((tr: any, i: number) => {
                        const nextTr = sig.changes[i + 1];
                        const startX = tr.time * zoomScale;
                        const endX = (nextTr ? nextTr.time : 400) * zoomScale;
                        const width = Math.max(1, endX - startX);

                        return (
                          <g key={i}>
                            <polygon
                              points={`${startX + 3},4 ${endX - 3},4 ${endX},16 ${endX - 3},28 ${startX + 3},28 ${startX},16`}
                              fill="rgba(6, 182, 212, 0.12)"
                              stroke="#0891b2"
                              strokeWidth="1.2"
                            />
                            {width > 28 && (
                              <text
                                x={startX + 6}
                                y="19"
                                fill="#0e7490"
                                fontSize="10"
                                fontFamily="Consolas"
                                fontWeight="bold"
                              >
                                {formatBusValue(tr.value, sig.width)}
                              </text>
                            )}
                          </g>
                        );
                      })
                    ) : (
                      // Single bit digital wire (high / low)
                      <path
                        d={sig.changes
                          .map((tr: any, i: number) => {
                            const nextTr = sig.changes[i + 1];
                            const x1 = tr.time * zoomScale;
                            const x2 = (nextTr ? nextTr.time : 400) * zoomScale;
                            const y = tr.value === "1" ? 8 : 24;
                            const prevY = i > 0 ? (sig.changes[i - 1].value === "1" ? 8 : 24) : y;
                            return `M ${x1} ${prevY} L ${x1} ${y} L ${x2} ${y}`;
                          })
                          .join(" ")}
                        fill="none"
                        stroke="#059669"
                        strokeWidth="1.5"
                      />
                    )}
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
