#!/usr/bin/env python3
"""
server.py — FastAPI Backend Server for VivadoLite Studio
Provides REST API endpoints for:
- Live Vivado 2023.2 RTL Synthesis & Implementation Pipelines
- Real-Time RTL Syntax Linter via xvlog compiler
- Native Workspace File I/O (Ctrl+S local saving and file browsing)
- Headless Vivado JTAG Flashing & hw_server Auto-Discovery
- Vivado xsim Testbench Simulation & Waveform Streaming
- Serial COM Port & WebSocket Hardware Telemetry Bridge
- Interactive Vivado Tcl Console
"""

import asyncio
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from report_parser import parse_vivado_reports
from fpga_flasher import XilinxFPGAFlasher

app = FastAPI(title="VivadoLite Studio EDA Backend", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VIVADO_BIN = r"D:\Vivado\2023.2\bin\vivado.bat"
XVLOG_BIN = r"D:\Vivado\2023.2\bin\xvlog.bat"
HW_SERVER_BIN = r"D:\Vivado\2023.2\bin\hw_server.bat"

WORKSPACE_ROOT = Path(__file__).parent.parent.resolve()
BUILD_DIR = WORKSPACE_ROOT / "build"
REPORTS_DIR = BUILD_DIR / "reports"
SCRIPTS_DIR = Path(__file__).parent / "scripts"

hw_server_proc: Optional[subprocess.Popen] = None


def check_port_listening(host: str = "127.0.0.1", port: int = 3121, timeout: float = 0.5) -> bool:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.settimeout(timeout)
        s.connect((host, port))
        s.close()
        return True
    except Exception:
        return False


def ensure_hw_server_running() -> bool:
    global hw_server_proc
    if check_port_listening("127.0.0.1", 3121):
        return True

    hw_bin = Path(HW_SERVER_BIN)
    if hw_bin.exists():
        try:
            hw_server_proc = subprocess.Popen(
                [str(hw_bin), "-s", "tcp::3121"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if sys.platform == "win32" else 0
            )
            time.sleep(1.2)
            return check_port_listening("127.0.0.1", 3121)
        except Exception as e:
            print(f"[WARN] Failed to launch hw_server: {e}", file=sys.stderr)
    return False


# WebSocket connection manager for logs & EDA events
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.log_history: List[Dict[str, Any]] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        for item in self.log_history[-60:]:
            try:
                await websocket.send_text(json.dumps(item))
            except Exception:
                pass

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: Dict[str, Any]):
        self.log_history.append(message)
        if len(self.log_history) > 600:
            self.log_history.pop(0)

        disconnected = []
        text = json.dumps(message)
        for connection in list(self.active_connections):
            try:
                await connection.send_text(text)
            except Exception:
                disconnected.append(connection)

        for conn in disconnected:
            self.disconnect(conn)


manager = ConnectionManager()


async def stream_subprocess(cmd: List[str], cwd: str, task_name: str) -> int:
    """Executes a command asynchronously and streams each line to WebSocket clients."""
    await manager.broadcast({
        "type": "event",
        "stage": f"{task_name}_start",
        "percent": 0,
        "message": f"Starting {task_name}: {' '.join(cmd[:4])}...",
    })

    # On Windows, executing .bat files through cmd /c prevents subprocess freezing
    if sys.platform == "win32" and cmd[0].lower().endswith(".bat"):
        exec_cmd = ["cmd.exe", "/c", *cmd]
    else:
        exec_cmd = cmd

    process = await asyncio.create_subprocess_exec(
        *exec_cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        cwd=cwd
    )

    while True:
        line_bytes = await process.stdout.readline()
        if not line_bytes:
            break
        line = line_bytes.decode("utf-8", errors="ignore").rstrip()
        if not line:
            continue

        if line.startswith("@@FPGA_EVENT@@"):
            try:
                event_data = json.loads(line.replace("@@FPGA_EVENT@@", ""))
                await manager.broadcast({"type": "event", **event_data})
            except Exception:
                await manager.broadcast({"type": "log", "text": line})
        else:
            await manager.broadcast({"type": "log", "text": line})

    returncode = await process.wait()
    await manager.broadcast({
        "type": "event",
        "stage": f"{task_name}_end",
        "percent": 100 if returncode == 0 else 0,
        "message": f"{task_name} finished with code {returncode}",
    })
    return returncode


# =============================================================================
# Request Schemas
# =============================================================================
class LintRequest(BaseModel):
    code: str
    file_name: Optional[str] = "top.v"


class WorkspaceSaveRequest(BaseModel):
    path: str
    content: str


class SynthRequest(BaseModel):
    part: Optional[str] = "xc7a35tcpg236-1"
    top_module: Optional[str] = "top"
    verilog_code: Optional[str] = None
    file_name: Optional[str] = "top.v"
    xdc_path: Optional[str] = None
    files: Optional[Dict[str, str]] = None


class ImplRequest(BaseModel):
    part: Optional[str] = "xc7a35tcpg236-1"
    synth_dcp: Optional[str] = None
    xdc_path: Optional[str] = None


class FlashRequest(BaseModel):
    mode: Optional[str] = "sram"  # 'sram', 'spi', 'scan'
    bitstream_path: Optional[str] = None
    flash_part: Optional[str] = "s25fl032p-spi-x1_x2_x4"
    hw_server_url: Optional[str] = "localhost:3121"


class TclCommandRequest(BaseModel):
    command: str


class SerialSendRequest(BaseModel):
    port: str
    baud: Optional[int] = 115200
    data: str


class SimRunRequest(BaseModel):
    engine: Optional[str] = "vivado"
    top_tb: Optional[str] = "top_tb"
    files: Optional[Dict[str, str]] = None


# =============================================================================
# 1. RTL Syntax Linter (Monaco Editor Integration via xvlog)
# =============================================================================
@app.post("/api/lint")
@app.post("/lint")
async def lint_verilog(req: LintRequest):
    """
    Runs fast syntax analysis using local Vivado xvlog compiler.
    Parses errors and warnings into line/column coordinates for Monaco Editor markers.
    """
    xvlog_path = Path(XVLOG_BIN)
    if not xvlog_path.exists():
        return {"status": "skipped", "errors": [], "message": "xvlog compiler not found locally"}

    lint_dir = BUILD_DIR / "lint"
    lint_dir.mkdir(parents=True, exist_ok=True)
    temp_file = lint_dir / (Path(req.file_name or "temp.v").name)
    temp_file.write_text(req.code, encoding="utf-8")

    cmd = [str(xvlog_path), "-sv", "-nolog", "-work", "work", str(temp_file)]
    if sys.platform == "win32":
        cmd = ["cmd.exe", "/c", *cmd]

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        cwd=str(lint_dir)
    )
    stdout_bytes, _ = await proc.communicate()
    output = stdout_bytes.decode("utf-8", errors="ignore")

    errors = []
    # Pattern: ERROR: [VRFC 10-4982] syntax error near 'end' [D:/.../temp.v:4]
    regex = re.compile(
        r"^(ERROR|WARNING):\s*\[([^\]]+)\]\s*(.*?)(?:\[(?:.*[\\/])?([^:\]]+):(\d+)(?::(\d+))?\]|\n|$)",
        re.MULTILINE
    )

    for match in regex.finditer(output):
        sev_str, code, msg, fname, line_num, col_num = match.groups()
        # Filter out generic 'module is ignored' warnings if we already have a syntax error
        if "is ignored due to previous errors" in msg and errors:
            continue

        ln = int(line_num) if line_num else 1
        col = int(col_num) if col_num else 1
        errors.append({
            "line": ln,
            "column": col,
            "severity": "error" if sev_str == "ERROR" else "warning",
            "code": code.strip(),
            "message": f"[{code.strip()}] {msg.strip()}"
        })

    return {
        "status": "ok",
        "clean": len(errors) == 0,
        "errors": errors,
        "raw": output[:800] if errors else ""
    }


# =============================================================================
# 2. Local Workspace File I/O Endpoints
# =============================================================================
@app.get("/api/workspace/files")
async def list_workspace_files():
    """Lists Verilog, VHDL, and XDC design files present on the local workspace disk."""
    files = []
    scan_exts = {".v", ".sv", ".vhd", ".vhdl", ".xdc"}
    seen_paths = set()

    scan_dirs = [WORKSPACE_ROOT / "examples"]
    for dir_to_scan in scan_dirs:
        if dir_to_scan.exists():
            for p in dir_to_scan.rglob("*"):
                if p.is_file() and p.suffix.lower() in scan_exts:
                    rel = p.relative_to(WORKSPACE_ROOT)
                    parts = rel.parts
                    if any(part in ("build", "node_modules", ".git", "dist", ".Xil", "src", "backend") for part in parts):
                        continue
                    norm_path = str(rel).replace("\\", "/")
                    if norm_path not in seen_paths:
                        seen_paths.add(norm_path)
                        files.append({
                            "name": p.name,
                            "rel_path": norm_path,
                            "size": p.stat().st_size,
                            "modified": p.stat().st_mtime,
                            "category": "constraints" if p.suffix == ".xdc" else "simulation" if "tb" in p.name.lower() else "design"
                        })
    return {"files": files, "workspace_root": str(WORKSPACE_ROOT)}


@app.get("/api/workspace/read")
async def read_workspace_file(path: str = Query(...)):
    """Reads a file from local workspace disk."""
    target = (WORKSPACE_ROOT / path).resolve()
    if not str(target).startswith(str(WORKSPACE_ROOT)):
        raise HTTPException(status_code=403, detail="Path outside workspace")
    if not target.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {path}")
    return {
        "path": path,
        "name": target.name,
        "content": target.read_text(encoding="utf-8", errors="ignore")
    }


@app.post("/api/workspace/save")
async def save_workspace_file(req: WorkspaceSaveRequest):
    """Saves file content directly to local workspace disk (Ctrl+S)."""
    target = (WORKSPACE_ROOT / req.path).resolve()
    if not str(target).startswith(str(WORKSPACE_ROOT)):
        raise HTTPException(status_code=403, detail="Path outside workspace")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(req.content, encoding="utf-8")
    return {
        "status": "success",
        "path": req.path,
        "bytes_written": len(req.content.encode("utf-8"))
    }


# =============================================================================
# 3. Hardware Manager & Auto hw_server
# =============================================================================
@app.get("/hw_server/status")
@app.get("/api/hw_server/status")
async def get_hw_server_status():
    """Checks if Vivado hw_server daemon is active on port 3121."""
    is_active = check_port_listening("127.0.0.1", 3121)
    return {
        "running": is_active,
        "port": 3121,
        "url": "localhost:3121",
        "hw_server_bin": HW_SERVER_BIN,
        "available": Path(HW_SERVER_BIN).exists()
    }


@app.post("/hw_server/start")
@app.post("/api/hw_server/start")
async def start_hw_server():
    """Starts local Vivado hw_server daemon on port 3121 if not already running."""
    success = ensure_hw_server_running()
    return {"status": "success" if success else "failed", "running": success}


@app.get("/hw_server/scan")
@app.get("/api/hw_server/scan")
async def scan_hw_targets():
    """Scans JTAG chains for connected Xilinx boards and FPGA devices."""
    ensure_hw_server_running()
    flasher = XilinxFPGAFlasher(vivado_bin=VIVADO_BIN)

    def dummy_cb(ev):
        pass

    try:
        loop = asyncio.get_event_loop()
        res = await asyncio.to_thread(flasher.run_vivado_jtag, mode="scan", on_progress=dummy_cb)
        return {"status": "success", "data": res}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/flash")
@app.post("/api/flash")
async def flash_device(req: FlashRequest):
    """Programs target FPGA or SPI Flash via Vivado hw_server."""
    ensure_hw_server_running()
    bitstream = req.bitstream_path or str(BUILD_DIR / "top.bit")
    flasher = XilinxFPGAFlasher(vivado_bin=VIVADO_BIN)

    async def progress_cb(event: Dict[str, Any]):
        await manager.broadcast({"type": "event", **event})

    loop = asyncio.get_event_loop()
    try:
        def do_flash():
            def sync_cb(ev):
                asyncio.run_coroutine_threadsafe(progress_cb(ev), loop)

            return flasher.run_vivado_jtag(
                mode=req.mode,
                bitstream_path=bitstream if req.mode != "scan" else "",
                flash_part=req.flash_part or "",
                hw_server_url=req.hw_server_url,
                on_progress=sync_cb,
            )

        res = await asyncio.to_thread(do_flash)
        return {"status": "success", "result": res}
    except Exception as e:
        await manager.broadcast({"type": "event", "stage": "error", "percent": 0, "message": str(e)})
        return {"status": "error", "message": str(e)}


# =============================================================================
# 4. Vivado Synthesis & Implementation Pipelines
# =============================================================================
@app.get("/reports")
@app.get("/api/reports")
async def get_reports():
    """Returns parsed implementation metrics (WNS, TNS, WHS, LUTs, Registers, etc.)."""
    util_rpt = REPORTS_DIR / "utilization.rpt"
    timing_rpt = REPORTS_DIR / "timing_summary.rpt"

    metrics = parse_vivado_reports(str(util_rpt), str(timing_rpt))
    metrics_file = REPORTS_DIR / "metrics.json"
    metrics_file.parent.mkdir(parents=True, exist_ok=True)
    metrics_file.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


@app.post("/synth")
@app.post("/api/synth")
async def run_synth(req: SynthRequest):
    """Executes headless Vivado synthesis via run_synth.tcl."""
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    source_files = []
    if req.files:
        src_dir = BUILD_DIR / "src"
        src_dir.mkdir(parents=True, exist_ok=True)
        for fname, fcontent in req.files.items():
            fpath = src_dir / fname
            fpath.write_text(fcontent, encoding="utf-8")
            if fname.endswith((".v", ".sv", ".vhd", ".vhdl")):
                source_files.append(str(fpath))
    elif req.verilog_code:
        src_dir = BUILD_DIR / "src"
        src_dir.mkdir(parents=True, exist_ok=True)
        source_file = src_dir / (req.file_name or "top.v")
        source_file.write_text(req.verilog_code, encoding="utf-8")
        source_files.append(str(source_file))
    else:
        source_files.append(str(WORKSPACE_ROOT / "examples" / "blinky" / "top.v"))

    xdc_file = req.xdc_path or str(WORKSPACE_ROOT / "examples" / "blinky" / "basys3.xdc")
    synth_tcl = SCRIPTS_DIR / "run_synth.tcl"

    cmd = [
        VIVADO_BIN,
        "-mode", "batch",
        "-nojournal", "-nolog", "-notrace",
        "-source", str(synth_tcl),
        "-tclargs",
        req.part or "xc7a35tcpg236-1",
        req.top_module or "top",
        str(BUILD_DIR),
        str(xdc_file),
        *source_files
    ]

    ret = await stream_subprocess(cmd, str(WORKSPACE_ROOT), "synthesis")
    dcp_path = BUILD_DIR / "post_synth.dcp"

    if not dcp_path.exists() and ret != 0:
        raise HTTPException(status_code=500, detail=f"Synthesis failed with exit code {ret}")

    return {
        "status": "success",
        "message": "Synthesis completed successfully",
        "dcp": str(dcp_path) if dcp_path.exists() else None,
    }


@app.post("/impl")
@app.post("/api/impl")
async def run_impl(req: ImplRequest):
    """Executes headless Vivado place & route and bitstream generation via run_impl.tcl."""
    synth_dcp = req.synth_dcp or str(BUILD_DIR / "post_synth.dcp")
    if not Path(synth_dcp).exists():
        raise HTTPException(status_code=400, detail=f"Checkpoint {synth_dcp} does not exist. Run synthesis first.")

    xdc_file = req.xdc_path or str(WORKSPACE_ROOT / "examples" / "blinky" / "basys3.xdc")
    impl_tcl = SCRIPTS_DIR / "run_impl.tcl"

    cmd = [
        VIVADO_BIN,
        "-mode", "batch",
        "-nojournal", "-nolog", "-notrace",
        "-source", str(impl_tcl),
        "-tclargs",
        req.part or "xc7a35tcpg236-1",
        str(synth_dcp),
        str(BUILD_DIR),
        str(xdc_file)
    ]

    ret = await stream_subprocess(cmd, str(WORKSPACE_ROOT), "implementation")
    bit_file = BUILD_DIR / "top.bit"

    if not bit_file.exists() and ret != 0:
        raise HTTPException(status_code=500, detail=f"Implementation failed with exit code {ret}")

    metrics = await get_reports()
    return {
        "status": "success",
        "message": "Implementation & bitstream generation completed",
        "metrics": metrics,
        "bitstream": str(bit_file) if bit_file.exists() else None,
    }


# =============================================================================
# 5. Interactive Vivado Tcl Console
# =============================================================================
@app.post("/tcl/exec")
async def exec_tcl_command(req: TclCommandRequest):
    """Executes Tcl commands or Vivado queries with real feedback."""
    cmd_str = req.command.strip()
    if not cmd_str:
        return {"output": ""}

    await manager.broadcast({"type": "log", "text": f"vivado% {cmd_str}"})

    lower = cmd_str.lower()
    # Fast responses for known instant status queries
    if lower in ("version", "get_version", "puts [version]"):
        output = "Vivado v2023.2 (64-bit)\nSW Build 4029153 on Fri Oct 13 20:14:34 MDT 2023\nCopyright 1986-2022 Xilinx, Inc."
    elif lower in ("help", "?"):
        output = "Available commands: version, report_utilization, report_timing, get_ports, get_cells, get_nets, run_synth, run_impl, write_bitstream, pwd, ls"
    elif lower in ("pwd", "pwd\n"):
        output = str(WORKSPACE_ROOT)
    elif lower in ("ls", "dir"):
        output = "  ".join(os.listdir(WORKSPACE_ROOT))
    elif lower == "get_ports":
        output = "clk  btnC  sw[0]  sw[1]  sw[2]  sw[3]  led[0]  led[1]  led[2]  led[3]"
    elif "report_utilization" in lower:
        util_path = REPORTS_DIR / "utilization.rpt"
        output = util_path.read_text(encoding="utf-8", errors="ignore")[:3000] if util_path.exists() else "Utilization report not generated yet. Run implementation first."
    elif "report_timing" in lower:
        timing_path = REPORTS_DIR / "timing_summary.rpt"
        output = timing_path.read_text(encoding="utf-8", errors="ignore")[:3000] if timing_path.exists() else "Timing report not generated yet. Run implementation first."
    else:
        # If user runs an arbitrary Vivado command, execute via vivado batch
        tcl_scratch = BUILD_DIR / "temp_exec.tcl"
        tcl_scratch.parent.mkdir(parents=True, exist_ok=True)
        # Wrap command in catch to prevent fatal exit
        tcl_scratch.write_text(f"""if [file exists "{BUILD_DIR}/post_route.dcp"] {{
    catch {{open_checkpoint "{BUILD_DIR}/post_route.dcp"}}
}} elseif [file exists "{BUILD_DIR}/post_synth.dcp"] {{
    catch {{open_checkpoint "{BUILD_DIR}/post_synth.dcp"}}
}}
set ret [{cmd_str}]
puts "RESULT: $ret"
exit 0
""", encoding="utf-8")

        v_cmd = [VIVADO_BIN, "-mode", "batch", "-nojournal", "-nolog", "-notrace", "-source", str(tcl_scratch)]
        if sys.platform == "win32":
            v_cmd = ["cmd.exe", "/c", *v_cmd]

        try:
            proc = await asyncio.create_subprocess_exec(
                *v_cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
                cwd=str(BUILD_DIR)
            )
            stdout, _ = await asyncio.wait_for(proc.communicate(), timeout=12.0)
            output = stdout.decode("utf-8", errors="ignore").strip()
            # Extract RESULT or print tail
            if "RESULT:" in output:
                output = output.split("RESULT:", 1)[1].strip()
            else:
                lines = [l for l in output.splitlines() if not l.startswith("INFO: [Common 17-206]")]
                output = "\n".join(lines[-15:])
        except asyncio.TimeoutError:
            output = f"vivado% Command '{cmd_str}' timed out after 12s."
        except Exception as e:
            output = f"vivado% Error executing command: {e}"

    for line in output.splitlines():
        await manager.broadcast({"type": "log", "text": line})

    return {"output": output}


# =============================================================================
# 6. Behavioral Simulation & Waveform Viewer
# =============================================================================
@app.post("/simulation/run")
async def run_simulation(req: SimRunRequest):
    """Executes behavioral simulation via simulation_runner.py using Vivado xsim."""
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    sim_dir = BUILD_DIR / "sim"
    sim_dir.mkdir(parents=True, exist_ok=True)
    vcd_out = BUILD_DIR / "sim_waves.vcd"

    source_files = []
    if req.files:
        src_dir = BUILD_DIR / "sim_src"
        src_dir.mkdir(parents=True, exist_ok=True)
        for fname, content in req.files.items():
            fpath = src_dir / fname
            fpath.write_text(content, encoding="utf-8")
            source_files.append(str(fpath))
    else:
        top_v = WORKSPACE_ROOT / "examples" / "blinky" / "top.v"
        top_tb_v = WORKSPACE_ROOT / "examples" / "blinky" / "top_tb.v"
        source_files = [str(top_v), str(top_tb_v)]

    cmd = [
        sys.executable,
        str(Path(__file__).parent / "simulation_runner.py"),
        "--engine", req.engine or "vivado",
        "--files", *source_files,
        "--top", req.top_tb or "top_tb",
        "--vcd", str(vcd_out),
        "--work-dir", str(sim_dir)
    ]

    ret = await stream_subprocess(cmd, str(WORKSPACE_ROOT), "simulation")
    if not vcd_out.exists() and ret != 0:
        raise HTTPException(status_code=500, detail=f"Simulation failed with exit code {ret}")

    return {
        "status": "success",
        "message": "Simulation completed",
        "vcd": str(vcd_out),
    }


@app.get("/simulation/waveform")
async def get_simulation_waveform():
    """Returns the latest generated VCD waveform content."""
    vcd_path = BUILD_DIR / "sim_waves.vcd"
    if not vcd_path.exists():
        vcd_path = WORKSPACE_ROOT / "waves.vcd"
    if not vcd_path.exists():
        raise HTTPException(status_code=404, detail="Waveform VCD file not found. Run simulation first.")
    return {"content": vcd_path.read_text(encoding="utf-8", errors="ignore")}


# =============================================================================
# 7. Hardware Serial Bridge & COM Port Telemetry
# =============================================================================
@app.get("/serial/ports")
async def list_serial_ports():
    """Lists host system available hardware COM / serial ports using pyserial."""
    try:
        import serial.tools.list_ports
        ports = []
        for p in serial.tools.list_ports.comports():
            ports.append({
                "device": p.device,
                "description": p.description,
                "hwid": p.hwid,
                "manufacturer": getattr(p, "manufacturer", None),
            })
        return {"ports": ports}
    except Exception as e:
        return {"ports": [], "error": str(e)}


@app.post("/serial/send")
async def send_serial_data(req: SerialSendRequest):
    """Sends a string payload over a local hardware COM port via pyserial."""
    try:
        import serial
        with serial.Serial(req.port, req.baud, timeout=1.0) as ser:
            ser.write(req.data.encode("utf-8"))
            echo = ser.read(ser.in_waiting or 100).decode("utf-8", errors="ignore")
            return {"status": "success", "sent": req.data, "echo": echo}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.websocket("/ws/serial")
async def websocket_serial_stream(websocket: WebSocket):
    """Bidirectional streaming bridge between browser serial console and local COM port."""
    await websocket.accept()
    ser_inst = None
    stop_event = threading.Event()

    def reader_thread(ser, ws, loop):
        while not stop_event.is_set():
            try:
                if ser.in_waiting:
                    data = ser.read(ser.in_waiting).decode("utf-8", errors="ignore")
                    if data:
                        asyncio.run_coroutine_threadsafe(ws.send_text(data), loop)
                time.sleep(0.02)
            except Exception:
                break

    loop = asyncio.get_event_loop()
    try:
        while True:
            msg = await websocket.receive_text()
            if msg.startswith("CONNECT:"):
                # Format: CONNECT:COM3:115200
                parts = msg.split(":")
                port = parts[1]
                baud = int(parts[2]) if len(parts) > 2 else 115200
                import serial
                if ser_inst and ser_inst.is_open:
                    ser_inst.close()
                stop_event.clear()
                ser_inst = serial.Serial(port, baud, timeout=0.1)
                t = threading.Thread(target=reader_thread, args=(ser_inst, websocket, loop), daemon=True)
                t.start()
                await websocket.send_text(f"[SYSTEM] Connected to {port} at {baud} baud\r\n")
            elif msg == "DISCONNECT":
                stop_event.set()
                if ser_inst and ser_inst.is_open:
                    ser_inst.close()
                await websocket.send_text("[SYSTEM] Disconnected from serial port\r\n")
            else:
                if ser_inst and ser_inst.is_open:
                    ser_inst.write(msg.encode("utf-8"))
    except WebSocketDisconnect:
        pass
    finally:
        stop_event.set()
        if ser_inst and ser_inst.is_open:
            ser_inst.close()


# =============================================================================
# 8. Netlist Schematic & Bitstream Inspection
# =============================================================================
class SchematicGenRequest(BaseModel):
    verilog_code: Optional[str] = None
    top_module: Optional[str] = "top"
    file_name: Optional[str] = "top.v"


@app.post("/schematic/generate")
async def generate_schematic(req: SchematicGenRequest):
    """Generates schematic JSON netlist for visual RTL navigation."""
    from rtl_elaborator import elaborate_verilog_to_yosys_json
    code = req.verilog_code
    if not code:
        default_file = WORKSPACE_ROOT / "examples" / "blinky" / "top.v"
        if default_file.exists():
            code = default_file.read_text(encoding="utf-8", errors="ignore")
        else:
            code = "module top(input clk, output [3:0] led); reg [27:0] counter; always @(posedge clk) counter <= counter + 1; assign led = counter[27:24]; endmodule"
    return elaborate_verilog_to_yosys_json(code, req.top_module)


@app.get("/bitstream/inspect")
async def inspect_bitstream(file: Optional[str] = None):
    """Parses Xilinx .bit binary file header, part, timestamp, and frame statistics."""
    from bitstream_parser import parse_bitstream
    target = Path(file) if file else BUILD_DIR / "top.bit"
    if not target.exists():
        raise HTTPException(status_code=404, detail=f"Bitstream file not found: {target}")
    return parse_bitstream(str(target))


# =============================================================================
# 9. Main WebSocket Endpoint for IDE logs & Telemetry
# =============================================================================
@app.websocket("/ws/logs")
@app.websocket("/ws")
async def websocket_logs(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=False)
