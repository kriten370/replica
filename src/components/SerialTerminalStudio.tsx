import React, { useState, useEffect, useRef } from "react";
import { Terminal, Send, Trash2, Power, RefreshCw, Cpu, CheckCircle2, AlertTriangle, ArrowDownCircle } from "lucide-react";

interface SerialPortInfo {
  device: string;
  description: string;
  manufacturer?: string;
}

export const SerialTerminalStudio: React.FC = () => {
  const [connectionMode, setConnectionMode] = useState<"webserial" | "pyserial" | "virtual">("virtual");
  const [isConnected, setIsConnected] = useState(false);
  const [baudRate, setBaudRate] = useState("115200");
  const [lineEnding, setLineEnding] = useState<"CRLF" | "LF" | "NONE">("CRLF");
  const [selectedComPort, setSelectedComPort] = useState("COM3");
  const [availableComPorts, setAvailableComPorts] = useState<SerialPortInfo[]>([]);
  const [inputMsg, setInputMsg] = useState("");
  const [terminalLines, setTerminalLines] = useState<Array<{ text: string; type: "in" | "out" | "info" | "err" }>>([
    { text: "=== VivadoLite Studio Embedded Hardware UART Terminal ===", type: "info" },
    { text: "Supports Web Serial API (Chrome/Edge direct USB), PySerial Bridge, & Virtual FPGA.", type: "info" },
  ]);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Web Serial API handles
  const webSerialPortRef = useRef<any>(null);
  const webSerialReaderRef = useRef<any>(null);
  const keepReadingRef = useRef<boolean>(false);

  const hasWebSerial = typeof navigator !== "undefined" && "serial" in navigator;

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [terminalLines]);

  // Query PySerial ports on mount
  const fetchPySerialPorts = async () => {
    try {
      const res = await fetch("/serial/ports");
      if (res.ok) {
        const data = await res.json();
        if (data.ports && data.ports.length > 0) {
          setAvailableComPorts(data.ports);
          setSelectedComPort(data.ports[0].device);
        }
      }
    } catch {
      // Backend not running
    }
  };

  useEffect(() => {
    fetchPySerialPorts();
  }, []);

  // Web Serial Connect
  const connectWebSerial = async () => {
    if (!hasWebSerial) {
      setTerminalLines((prev) => [
        ...prev,
        { text: "[ERROR] Web Serial API not supported in this browser. Use Chrome/Edge or PySerial bridge.", type: "err" },
      ]);
      return;
    }

    try {
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: parseInt(baudRate, 10) });
      webSerialPortRef.current = port;
      keepReadingRef.current = true;
      setIsConnected(true);
      setConnectionMode("webserial");

      setTerminalLines((prev) => [
        ...prev,
        { text: `[INFO] Web Serial connected @ ${baudRate} baud (8-N-1)`, type: "info" },
      ]);

      // Read loop
      const readLoop = async () => {
        const textDecoder = new TextDecoder();
        while (port.readable && keepReadingRef.current) {
          const reader = port.readable.getReader();
          webSerialReaderRef.current = reader;
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              if (value) {
                const chunk = textDecoder.decode(value);
                setTerminalLines((prev) => [...prev, { text: chunk, type: "out" }]);
              }
            }
          } catch (err: any) {
            console.error("Web Serial read error:", err);
          } finally {
            reader.releaseLock();
          }
        }
      };
      readLoop();
    } catch (err: any) {
      setTerminalLines((prev) => [
        ...prev,
        { text: `[ERROR] Failed to open Web Serial port: ${err.message}`, type: "err" },
      ]);
    }
  };

  const disconnectWebSerial = async () => {
    keepReadingRef.current = false;
    try {
      if (webSerialReaderRef.current) {
        await webSerialReaderRef.current.cancel();
      }
      if (webSerialPortRef.current) {
        await webSerialPortRef.current.close();
      }
    } catch (err) {
      console.error(err);
    }
    webSerialPortRef.current = null;
    webSerialReaderRef.current = null;
    setIsConnected(false);
    setTerminalLines((prev) => [...prev, { text: "[INFO] Web Serial port closed.", type: "info" }]);
  };

  // Connect Toggle
  const handleConnectToggle = async () => {
    if (isConnected) {
      if (connectionMode === "webserial") {
        await disconnectWebSerial();
      } else {
        setIsConnected(false);
        setTerminalLines((prev) => [...prev, { text: `[INFO] Disconnected from ${selectedComPort}`, type: "info" }]);
      }
    } else {
      if (connectionMode === "webserial") {
        await connectWebSerial();
      } else if (connectionMode === "pyserial") {
        setIsConnected(true);
        setTerminalLines((prev) => [
          ...prev,
          { text: `[INFO] PySerial Bridge active on ${selectedComPort} @ ${baudRate} baud`, type: "info" },
        ]);
      } else {
        // Virtual mode
        setIsConnected(true);
        setTerminalLines((prev) => [
          ...prev,
          { text: `[INFO] Virtual FPGA UART Bridge activated @ ${baudRate} baud`, type: "info" },
          { text: "[FPGA] Artix-7 A35T Blinky Core Initialized (100MHz sys_clk)", type: "out" },
          { text: "[FPGA] Ready. Commands: 'ping', 'status', 'sw', 'led', 'help'", type: "out" },
        ]);
      }
    }
  };

  // Handle Send
  const handleSend = async () => {
    if (!inputMsg.trim()) return;
    const msgToSend = inputMsg;
    setInputMsg("");

    let payload = msgToSend;
    if (lineEnding === "CRLF") payload += "\r\n";
    else if (lineEnding === "LF") payload += "\n";

    setTerminalLines((prev) => [...prev, { text: `> ${msgToSend}`, type: "in" }]);

    if (connectionMode === "webserial" && webSerialPortRef.current?.writable) {
      try {
        const writer = webSerialPortRef.current.writable.getWriter();
        await writer.write(new TextEncoder().encode(payload));
        writer.releaseLock();
      } catch (err: any) {
        setTerminalLines((prev) => [
          ...prev,
          { text: `[ERROR] Web Serial write failed: ${err.message}`, type: "err" },
        ]);
      }
    } else if (connectionMode === "pyserial") {
      try {
        const res = await fetch("/serial/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            port: selectedComPort,
            baud: parseInt(baudRate, 10),
            data: payload,
          }),
        });
        const resJson = await res.json();
        if (resJson.echo) {
          setTerminalLines((prev) => [...prev, { text: resJson.echo, type: "out" }]);
        }
      } catch (err: any) {
        setTerminalLines((prev) => [
          ...prev,
          { text: `[ERROR] PySerial bridge communication failed: ${err.message}`, type: "err" },
        ]);
      }
    } else {
      // Virtual FPGA simulation responses
      setTimeout(() => {
        const cmd = msgToSend.trim().toLowerCase();
        if (cmd === "ping") {
          setTerminalLines((prev) => [...prev, { text: "[FPGA] PONG! (Latency: 0.12ms)", type: "out" }]);
        } else if (cmd === "status") {
          setTerminalLines((prev) => [
            ...prev,
            { text: "[FPGA] Status: RUNNING | Clock: 100MHz | Temperature: 36.4°C | VCCINT: 1.002V", type: "out" },
          ]);
        } else if (cmd === "sw") {
          setTerminalLines((prev) => [...prev, { text: "[FPGA] SW[15:0] Register: 0x00A5 (Switches [7, 5, 2, 0] ON)", type: "out" }]);
        } else if (cmd === "led") {
          setTerminalLines((prev) => [...prev, { text: "[FPGA] LED[15:0] Register: 0x00A5 (Synchronized)", type: "out" }]);
        } else if (cmd === "help") {
          setTerminalLines((prev) => [
            ...prev,
            { text: "[FPGA] Supported commands: ping, status, sw, led, reset, version", type: "out" },
          ]);
        } else {
          setTerminalLines((prev) => [
            ...prev,
            { text: `[FPGA ECHO] 0x${BufferOrHex(msgToSend)}: "${msgToSend}"`, type: "out" },
          ]);
        }
      }, 50);
    }
  };

  const BufferOrHex = (str: string) => {
    return Array.from(str)
      .map((c) => c.charCodeAt(0).toString(16).padStart(2, "0"))
      .join(" ");
  };

  return (
    <div
      className="flex flex-col h-full overflow-hidden select-none text-[12px]"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      {/* Top Vivado Hardware Manager Style Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between p-2 border-b gap-2"
        style={{ backgroundColor: "var(--bg-header)", borderColor: "var(--border-main)" }}
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-blue-600" />
          <span className="font-bold text-[12px] text-[var(--text-main)]">Hardware Serial Terminal (USB-UART)</span>

          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] text-[10px] font-mono font-bold border ${
              isConnected
                ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-400"
                : "bg-[var(--bg-surface)] border-[var(--border-main)] text-[var(--text-secondary)]"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"}`} />
            <span>{isConnected ? `Connected (${connectionMode})` : "Disconnected"}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 text-[11px] font-mono">
          {/* Mode Selector */}
          <label className="text-[var(--text-secondary)]">Mode:</label>
          <select
            value={connectionMode}
            onChange={(e) => setConnectionMode(e.target.value as any)}
            disabled={isConnected}
            className="bg-[var(--bg-surface)] border px-1.5 py-0.5 rounded-[2px] text-[var(--text-main)] focus:outline-none"
            style={{ borderColor: "var(--border-main)" }}
          >
            <option value="virtual">Virtual FPGA Bridge</option>
            {hasWebSerial && <option value="webserial">Web Serial API (Direct USB)</option>}
            <option value="pyserial">PySerial Backend</option>
          </select>

          {/* Port / Device */}
          {connectionMode === "pyserial" && (
            <>
              <label className="text-[var(--text-secondary)]">Port:</label>
              <select
                value={selectedComPort}
                onChange={(e) => setSelectedComPort(e.target.value)}
                disabled={isConnected}
                className="bg-[var(--bg-surface)] border px-1.5 py-0.5 rounded-[2px] text-[var(--text-main)] focus:outline-none"
                style={{ borderColor: "var(--border-main)" }}
              >
                {availableComPorts.length > 0 ? (
                  availableComPorts.map((p) => (
                    <option key={p.device} value={p.device}>
                      {p.device} ({p.description})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="COM3">COM3 (Digilent USB)</option>
                    <option value="COM4">COM4 (FTDI UART)</option>
                    <option value="COM5">COM5 (CP2102)</option>
                  </>
                )}
              </select>
            </>
          )}

          {/* Baud Rate */}
          <label className="text-[var(--text-secondary)]">Baud:</label>
          <select
            value={baudRate}
            onChange={(e) => setBaudRate(e.target.value)}
            disabled={isConnected}
            className="bg-[var(--bg-surface)] border px-1.5 py-0.5 rounded-[2px] text-[var(--text-main)] focus:outline-none"
            style={{ borderColor: "var(--border-main)" }}
          >
            <option value="9600">9600</option>
            <option value="19200">19200</option>
            <option value="57600">57600</option>
            <option value="115200">115200</option>
            <option value="921600">921600</option>
          </select>

          {/* Line Ending */}
          <label className="text-[var(--text-secondary)]">EOL:</label>
          <select
            value={lineEnding}
            onChange={(e) => setLineEnding(e.target.value as any)}
            className="bg-[var(--bg-surface)] border px-1.5 py-0.5 rounded-[2px] text-[var(--text-main)] focus:outline-none"
            style={{ borderColor: "var(--border-main)" }}
          >
            <option value="CRLF">CRLF (\r\n)</option>
            <option value="LF">LF (\n)</option>
            <option value="NONE">None</option>
          </select>

          {/* Connect Button */}
          <button
            onClick={handleConnectToggle}
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded-[2px] text-[11px] font-bold border transition-colors ${
              isConnected
                ? "bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-700 dark:text-rose-400 hover:bg-rose-100"
                : "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
            }`}
          >
            <Power className="w-3 h-3" />
            <span>{isConnected ? "Disconnect" : "Connect"}</span>
          </button>

          {/* Clear */}
          <button
            onClick={() => setTerminalLines([])}
            className="p-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
            style={{ borderColor: "var(--border-main)" }}
            title="Clear Terminal Output"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Output Area */}
      <div
        className="flex-1 overflow-y-auto p-3 font-mono text-[11px] space-y-1 select-text"
        style={{ backgroundColor: "var(--bg-app)" }}
      >
        {terminalLines.map((l, i) => (
          <div key={i} className="leading-tight">
            {l.type === "in" && (
              <span className="text-cyan-600 dark:text-cyan-400 font-bold">{l.text}</span>
            )}
            {l.type === "out" && (
              <span className="text-emerald-700 dark:text-emerald-400">{l.text}</span>
            )}
            {l.type === "info" && (
              <span className="text-blue-600 dark:text-blue-400">{l.text}</span>
            )}
            {l.type === "err" && (
              <span className="text-rose-600 dark:text-rose-400 font-bold">{l.text}</span>
            )}
          </div>
        ))}
        <div ref={terminalEndRef} />
      </div>

      {/* Command Send Bar */}
      <div
        className="flex items-center gap-2 p-2 border-t"
        style={{ backgroundColor: "var(--bg-header)", borderColor: "var(--border-main)" }}
      >
        <span className="font-mono text-blue-600 font-bold text-[12px] pl-1">&gt;</span>
        <input
          type="text"
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder={
            isConnected
              ? "Type UART payload and press Enter (e.g., 'ping', 'status', 'sw')..."
              : "Connect port to send UART commands..."
          }
          disabled={!isConnected}
          className="flex-1 bg-[var(--bg-surface)] border px-2 py-1 rounded-[2px] text-[11px] font-mono text-[var(--text-main)] focus:outline-none"
          style={{ borderColor: "var(--border-main)" }}
        />
        <button
          onClick={handleSend}
          disabled={!isConnected || !inputMsg.trim()}
          className="flex items-center gap-1 px-3 py-1 rounded-[2px] bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-[11px] font-medium"
        >
          <Send className="w-3 h-3" />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
};
