import React, { useState, useEffect } from "react";
import { Sliders, ToggleLeft, ToggleRight, Radio, Eye, Play, Square, RotateCcw, Cpu } from "lucide-react";

export const VirtualIoStudio: React.FC = () => {
  const [switches, setSwitches] = useState<boolean[]>(Array(16).fill(false));
  const [buttons, setButtons] = useState<{ [key: string]: boolean }>({
    btnC: false,
    btnU: false,
    btnL: false,
    btnR: false,
    btnD: false,
  });
  const [isAutoClockRunning, setIsAutoClockRunning] = useState<boolean>(true);
  const [clockCounter, setClockCounter] = useState<number>(0);

  // Auto-clock effect simulating 100MHz clock scaled down for human visual tracking
  useEffect(() => {
    if (!isAutoClockRunning) return;
    const interval = setInterval(() => {
      setClockCounter((prev) => (prev + 1) & 0xffff);
    }, 150);
    return () => clearInterval(interval);
  }, [isAutoClockRunning]);

  const toggleSwitch = (index: number) => {
    setSwitches((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  };

  // Compute virtual LED status based on counter or switches
  const leds = switches.map((sw, i) => {
    if (buttons.btnC) return !sw;
    if (isAutoClockRunning) {
      // High bits driven by counter, lower bits masked by switches
      const bitFromCounter = (clockCounter >> i) & 1;
      return sw ? Boolean(bitFromCounter) : false;
    }
    return sw;
  });

  const hexSwitches = switches
    .reduce((acc, val, i) => acc + (val ? 1 << i : 0), 0)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");

  const hexLeds = leds
    .reduce((acc, val, i) => acc + (val ? 1 << i : 0), 0)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");

  // 7-Segment display simulation for Basys 3 (4 digits)
  // Segments: 0-9 digits map to active-low 7-segment bitmask (A=0x01, B=0x02, C=0x04, D=0x08, E=0x10, F=0x20, G=0x40)
  const segmentHexDigits = isAutoClockRunning
    ? clockCounter.toString(16).toUpperCase().padStart(4, "0").split("")
    : hexSwitches.split("");

  // 7-Segment SVG Renderer
  const render7SegmentDigit = (char: string) => {
    const val = parseInt(char, 16) || 0;
    // Standard 7 segment active table (A, B, C, D, E, F, G)
    const segMap: Record<number, boolean[]> = {
      0x0: [true, true, true, true, true, true, false],
      0x1: [false, true, true, false, false, false, false],
      0x2: [true, true, false, true, true, false, true],
      0x3: [true, true, true, true, false, false, true],
      0x4: [false, true, true, false, false, true, true],
      0x5: [true, false, true, true, false, true, true],
      0x6: [true, false, true, true, true, true, true],
      0x7: [true, true, true, false, false, false, false],
      0x8: [true, true, true, true, true, true, true],
      0x9: [true, true, true, true, false, true, true],
      0xa: [true, true, true, false, true, true, true],
      0xb: [false, false, true, true, true, true, true],
      0xc: [true, false, false, true, true, true, false],
      0xd: [false, true, true, true, true, false, true],
      0xe: [true, false, false, true, true, true, true],
      0xf: [true, false, false, false, true, true, true],
    };
    const activeSegs = segMap[val] || [false, false, false, false, false, false, false];

    return (
      <svg className="w-10 h-16" viewBox="0 0 60 90">
        {/* A */}
        <polygon points="12,6 48,6 44,12 16,12" fill={activeSegs[0] ? "#ef4444" : "#27272a"} />
        {/* B */}
        <polygon points="50,14 50,42 44,38 44,18" fill={activeSegs[1] ? "#ef4444" : "#27272a"} />
        {/* C */}
        <polygon points="50,48 50,76 44,72 44,52" fill={activeSegs[2] ? "#ef4444" : "#27272a"} />
        {/* D */}
        <polygon points="12,84 48,84 44,78 16,78" fill={activeSegs[3] ? "#ef4444" : "#27272a"} />
        {/* E */}
        <polygon points="10,48 16,52 16,72 10,76" fill={activeSegs[4] ? "#ef4444" : "#27272a"} />
        {/* F */}
        <polygon points="10,14 16,18 16,38 10,42" fill={activeSegs[5] ? "#ef4444" : "#27272a"} />
        {/* G */}
        <polygon points="14,45 46,45 42,48 18,48" fill={activeSegs[6] ? "#ef4444" : "#27272a"} />
        {/* DP */}
        <circle cx="55" cy="81" r="3" fill="#27272a" />
      </svg>
    );
  };

  return (
    <div
      className="flex flex-col gap-3 p-3 h-full overflow-y-auto select-none text-[12px]"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      {/* Top Banner */}
      <div
        className="flex items-center justify-between p-2.5 rounded-[2px] border"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-blue-600" />
          <div>
            <h2 className="text-[12px] font-bold text-[var(--text-main)]">
              Hardware Manager — Virtual I/O (VIO) & Logic Stimulator
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Real-time hardware emulation of Digilent Basys 3 / Artix-7 GPIO peripherals
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px]">
          <button
            onClick={() => setIsAutoClockRunning(!isAutoClockRunning)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border font-sans font-medium transition-colors ${
              isAutoClockRunning
                ? "bg-amber-50 dark:bg-amber-950/60 border-amber-400 text-amber-700 dark:text-amber-400"
                : "bg-blue-600 border-blue-600 text-white"
            }`}
          >
            {isAutoClockRunning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{isAutoClockRunning ? "Pause Clock" : "Run Clock"}</span>
          </button>

          <div
            className="px-2 py-0.5 rounded-[2px] border bg-[var(--bg-header)]"
            style={{ borderColor: "var(--border-main)" }}
          >
            SW Reg: <strong className="text-amber-600 dark:text-amber-400">0x{hexSwitches}</strong>
          </div>
          <div
            className="px-2 py-0.5 rounded-[2px] border bg-[var(--bg-header)]"
            style={{ borderColor: "var(--border-main)" }}
          >
            LED Reg: <strong className="text-emerald-600 dark:text-emerald-400">0x{hexLeds}</strong>
          </div>
        </div>
      </div>

      {/* 7-Segment Display & Pushbuttons Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* 4-Digit 7-Segment Display */}
        <div
          className="p-3 rounded-[2px] border flex flex-col gap-2"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
        >
          <div className="flex justify-between items-center text-[11px] font-bold text-[var(--text-secondary)] uppercase">
            <span>4-Digit 7-Segment Display (Anodes AN3..AN0, Cathodes CA..CG)</span>
            <span className="font-mono text-rose-500">
              Value: 0x{segmentHexDigits.join("")}
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 p-3 bg-zinc-950 rounded-[2px] border border-zinc-800">
            {segmentHexDigits.map((char, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className="text-[9px] font-mono text-zinc-500 mb-1">AN{3 - idx}</span>
                {render7SegmentDigit(char)}
              </div>
            ))}
          </div>
        </div>

        {/* 5-Way Push Buttons */}
        <div
          className="p-3 rounded-[2px] border flex flex-col gap-2"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
        >
          <div className="flex justify-between items-center text-[11px] font-bold text-[var(--text-secondary)] uppercase">
            <span>Basys 3 Directional Push Buttons</span>
            <button
              onClick={() =>
                setButtons({ btnC: false, btnU: false, btnL: false, btnR: false, btnD: false })
              }
              className="text-[10px] text-blue-600 hover:underline"
            >
              Release All
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <div className="grid grid-cols-3 gap-2 w-44">
              <div />
              <button
                onMouseDown={() => setButtons((b) => ({ ...b, btnU: true }))}
                onMouseUp={() => setButtons((b) => ({ ...b, btnU: false }))}
                className={`p-2 rounded-[2px] border text-[10px] font-mono font-bold transition-all ${
                  buttons.btnU
                    ? "bg-blue-600 text-white border-blue-600 scale-95"
                    : "bg-[var(--bg-header)] hover:bg-[var(--bg-hover)] text-[var(--text-main)] border-[var(--border-main)]"
                }`}
              >
                btnU
              </button>
              <div />

              <button
                onMouseDown={() => setButtons((b) => ({ ...b, btnL: true }))}
                onMouseUp={() => setButtons((b) => ({ ...b, btnL: false }))}
                className={`p-2 rounded-[2px] border text-[10px] font-mono font-bold transition-all ${
                  buttons.btnL
                    ? "bg-blue-600 text-white border-blue-600 scale-95"
                    : "bg-[var(--bg-header)] hover:bg-[var(--bg-hover)] text-[var(--text-main)] border-[var(--border-main)]"
                }`}
              >
                btnL
              </button>
              <button
                onMouseDown={() => setButtons((b) => ({ ...b, btnC: true }))}
                onMouseUp={() => setButtons((b) => ({ ...b, btnC: false }))}
                className={`p-2 rounded-[2px] border text-[10px] font-mono font-bold transition-all ${
                  buttons.btnC
                    ? "bg-rose-600 text-white border-rose-600 scale-95"
                    : "bg-[var(--bg-header)] hover:bg-[var(--bg-hover)] text-[var(--text-main)] border-[var(--border-main)]"
                }`}
              >
                btnC
              </button>
              <button
                onMouseDown={() => setButtons((b) => ({ ...b, btnR: true }))}
                onMouseUp={() => setButtons((b) => ({ ...b, btnR: false }))}
                className={`p-2 rounded-[2px] border text-[10px] font-mono font-bold transition-all ${
                  buttons.btnR
                    ? "bg-blue-600 text-white border-blue-600 scale-95"
                    : "bg-[var(--bg-header)] hover:bg-[var(--bg-hover)] text-[var(--text-main)] border-[var(--border-main)]"
                }`}
              >
                btnR
              </button>

              <div />
              <button
                onMouseDown={() => setButtons((b) => ({ ...b, btnD: true }))}
                onMouseUp={() => setButtons((b) => ({ ...b, btnD: false }))}
                className={`p-2 rounded-[2px] border text-[10px] font-mono font-bold transition-all ${
                  buttons.btnD
                    ? "bg-blue-600 text-white border-blue-600 scale-95"
                    : "bg-[var(--bg-header)] hover:bg-[var(--bg-hover)] text-[var(--text-main)] border-[var(--border-main)]"
                }`}
              >
                btnD
              </button>
              <div />
            </div>
          </div>
        </div>
      </div>

      {/* Virtual LEDs (LED15 .. LED0) */}
      <div
        className="p-3 rounded-[2px] border flex flex-col gap-2"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)] uppercase">
          <span>Active Outputs: FPGA User LEDs (LED15 .. LED0)</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400">
            Active: {leds.filter(Boolean).length} / 16
          </span>
        </div>

        <div className="grid grid-cols-8 md:grid-cols-16 gap-1.5">
          {leds.map((val, idx) => {
            const ledNum = 15 - idx;
            const isLit = leds[ledNum];
            return (
              <div
                key={ledNum}
                className={`flex flex-col items-center justify-between p-2 rounded-[2px] border text-[10px] font-mono transition-all ${
                  isLit
                    ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-400 shadow-sm"
                    : "bg-[var(--bg-header)] border-[var(--border-main)] text-[var(--text-secondary)] opacity-60"
                }`}
              >
                <span className="font-bold">L{ledNum}</span>
                <span
                  className={`w-3 h-3 rounded-full my-1 transition-all ${
                    isLit ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" : "bg-zinc-400 dark:bg-zinc-700"
                  }`}
                />
                <span className="font-bold">{isLit ? "1" : "0"}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Virtual Switches (SW15 .. SW0) */}
      <div
        className="p-3 rounded-[2px] border flex flex-col gap-2"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)] uppercase">
          <span>Stimulus Inputs: Slide Switches (SW15 .. SW0)</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSwitches(Array(16).fill(true))}
              className="text-[10px] text-blue-600 hover:underline"
            >
              Set All 1
            </button>
            <span className="text-[var(--border-main)]">|</span>
            <button
              onClick={() => setSwitches(Array(16).fill(false))}
              className="text-[10px] text-blue-600 hover:underline"
            >
              Clear All 0
            </button>
          </div>
        </div>

        <div className="grid grid-cols-8 md:grid-cols-16 gap-1.5">
          {switches.map((val, idx) => {
            const swNum = 15 - idx;
            const isSet = switches[swNum];
            return (
              <button
                key={swNum}
                onClick={() => toggleSwitch(swNum)}
                className={`flex flex-col items-center justify-between p-2 rounded-[2px] border text-[10px] font-mono transition-all ${
                  isSet
                    ? "bg-amber-50 dark:bg-amber-950/60 border-amber-400 text-amber-700 dark:text-amber-400"
                    : "bg-[var(--bg-header)] border-[var(--border-main)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <span className="font-bold">SW{swNum}</span>
                <span
                  className={`w-3.5 h-6 rounded-full my-1 flex items-center justify-center p-0.5 border ${
                    isSet
                      ? "bg-amber-500 border-amber-600"
                      : "bg-zinc-300 dark:bg-zinc-700 border-zinc-400 dark:border-zinc-600"
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full bg-white transition-transform ${
                      isSet ? "-translate-y-1" : "translate-y-1"
                    }`}
                  />
                </span>
                <span className="font-bold">{isSet ? "1" : "0"}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
