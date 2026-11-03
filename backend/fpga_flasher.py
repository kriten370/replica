#!/usr/bin/env python3
"""
fpga_flasher.py — Dual-Engine Xilinx FPGA JTAG Programmer (Vivado Headless Tcl + openFPGALoader)
Supports live streaming of @@FPGA_EVENT@@ telemetry markers.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Callable, Dict, Any, Optional

DEFAULT_VIVADO_BAT = r"D:\Vivado\2023.2\bin\vivado.bat"

BOARD_SPI_FLASH_PARTS: Dict[str, str] = {
    "basys3": "s25fl032p-spi-x1_x2_x4",
    "arty_a7_35t": "mt25ql128-spi-x1_x2_x4",
    "arty_a7_100t": "mt25ql128-spi-x1_x2_x4",
    "nexys_a7_100t": "s25fl128sxxxxxx0-spi-x1_x2_x4",
    "cmod_a7": "mx25l3233f-spi-x1_x2_x4",
}

EVENT_PREFIX = "@@FPGA_EVENT@@"
PROGRESS_REGEX = re.compile(r"(\d{1,3})%")


def default_progress_printer(event: Dict[str, Any]) -> None:
    stage = event.get("stage", "info").upper()
    pct = event.get("percent", 0)
    msg = event.get("message", "")
    bar_len = 25
    filled = int(bar_len * pct / 100)
    bar = "#" * filled + "-" * (bar_len - filled)
    sys.stdout.write(f"\r[{bar}] {pct:3d}% | {stage:<18} | {msg}\n")
    sys.stdout.flush()


class XilinxFPGAFlasher:
    def __init__(
        self,
        vivado_bin: str = DEFAULT_VIVADO_BAT,
        tcl_script_path: Optional[str] = None,
    ):
        self.vivado_bin = vivado_bin
        self.tcl_script_path = (
            Path(tcl_script_path).resolve()
            if tcl_script_path
            else Path(__file__).parent / "scripts" / "flash_fpga.tcl"
        )

    def _verify_vivado(self) -> None:
        if not Path(self.vivado_bin).exists() and not shutil.which(self.vivado_bin):
            raise FileNotFoundError(
                f"Vivado executable not found at '{self.vivado_bin}'. "
                "Update DEFAULT_VIVADO_BAT or pass --vivado-bin."
            )
        if not self.tcl_script_path.exists():
            raise FileNotFoundError(
                f"Tcl script not found at '{self.tcl_script_path}'."
            )

    def run_vivado_jtag(
        self,
        mode: str = "scan",
        bitstream_path: str = "",
        flash_part: str = "",
        hw_server_url: str = "localhost:3121",
        on_progress: Callable[[Dict[str, Any]], None] = default_progress_printer,
    ) -> Dict[str, Any]:
        """Runs flash_fpga.tcl in headless Vivado batch mode with real-time progress callbacks."""
        self._verify_vivado()

        cmd = [
            self.vivado_bin,
            "-mode",
            "batch",
            "-nojournal",
            "-nolog",
            "-notrace",
            "-source",
            str(self.tcl_script_path),
            "-tclargs",
            mode,
            bitstream_path,
            flash_part,
            hw_server_url,
        ]

        on_progress({
            "stage": "spawn",
            "percent": 1,
            "message": f"Launching headless Vivado JTAG bridge ({Path(self.vivado_bin).name})...",
            "data": {"cmd": cmd},
        })

        last_event: Dict[str, Any] = {}
        current_pct = 1

        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            universal_newlines=True,
        )

        assert process.stdout is not None
        for raw_line in process.stdout:
            line = raw_line.strip()
            if not line:
                continue

            # Parse structured @@FPGA_EVENT@@ JSON markers
            if EVENT_PREFIX in line:
                json_part = line.split(EVENT_PREFIX, 1)[1]
                try:
                    event = json.loads(json_part)
                    current_pct = event.get("percent", current_pct)
                    last_event = event
                    on_progress(event)
                except json.JSONDecodeError:
                    pass
                continue

            # Forward Vivado Labtools percent lines during SPI Flash erasing/programming
            if "Labtools 27-" in line or "%" in line:
                match = PROGRESS_REGEX.search(line)
                if match:
                    sub_pct = min(100, int(match.group(1)))
                    scaled_pct = min(98, max(current_pct, 60 + int(sub_pct * 0.35)))
                    on_progress({
                        "stage": "vivado_labtools",
                        "percent": scaled_pct,
                        "message": line,
                        "data": {},
                    })
            elif line.startswith("ERROR:"):
                on_progress({
                    "stage": "vivado_error",
                    "percent": current_pct,
                    "message": line,
                    "data": {},
                })

        return_code = process.wait()
        if return_code != 0 or last_event.get("stage") == "error":
            error_msg = last_event.get("message", f"Vivado exited with code {return_code}")
            raise RuntimeError(error_msg)

        return last_event

    def flash_with_openfpgaloader(
        self,
        bitstream_path: str,
        board: str = "",
        write_flash: bool = False,
        on_progress: Callable[[Dict[str, Any]], None] = default_progress_printer,
    ) -> Dict[str, Any]:
        """Fast ~2-second openFPGALoader alternative if installed."""
        exe = shutil.which("openFPGALoader")
        if not exe:
            raise FileNotFoundError("openFPGALoader not found on PATH.")

        cmd = [exe]
        if board:
            cmd.extend(["-b", board])
        if write_flash or bitstream_path.lower().endswith(".bin"):
            cmd.append("-f")
        cmd.append(bitstream_path)

        on_progress({
            "stage": "openfpgaloader_start",
            "percent": 10,
            "message": f"Running {' '.join(cmd)}",
            "data": {},
        })

        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )

        assert process.stdout is not None
        for raw_line in process.stdout:
            line = raw_line.strip()
            if not line:
                continue
            match = PROGRESS_REGEX.search(line)
            pct = int(match.group(1)) if match else 50
            on_progress({
                "stage": "openfpgaloader_progress",
                "percent": min(99, pct),
                "message": line,
                "data": {},
            })

        rc = process.wait()
        if rc != 0:
            raise RuntimeError(f"openFPGALoader failed with exit code {rc}")

        result = {
            "stage": "complete",
            "percent": 100,
            "message": "openFPGALoader programming complete.",
            "data": {"file": bitstream_path, "engine": "openFPGALoader"},
        }
        on_progress(result)
        return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Headless Xilinx FPGA JTAG Programmer")
    parser.add_argument("action", choices=["scan", "program"], help="Scan JTAG chain or program FPGA")
    parser.add_argument("--file", "-f", default="", help="Path to .bit, .bin, or .mcs file")
    parser.add_argument("--board", "-b", default="", help="Board preset (basys3, arty_a7_35t, nexys_a7_100t, cmod_a7)")
    parser.add_argument("--flash-part", default="", help="Explicit Vivado cfgmem SPI flash part name")
    parser.add_argument("--engine", choices=["vivado", "openfpgaloader"], default="vivado")
    parser.add_argument("--vivado-bin", default=DEFAULT_VIVADO_BAT, help="Path to vivado.bat")
    args = parser.parse_args()

    flasher = XilinxFPGAFlasher(vivado_bin=args.vivado_bin)
    try:
        if args.action == "scan":
            res = flasher.run_vivado_jtag(mode="scan")
            print("\nScan Result JSON:", json.dumps(res.get("data", {}), indent=2))
        else:
            if not args.file:
                parser.error("--file is required when action is 'program'")
            if args.engine == "openfpgaloader":
                flasher.flash_with_openfpgaloader(args.file, board=args.board)
            else:
                spi_part = args.flash_part or BOARD_SPI_FLASH_PARTS.get(args.board.lower(), "")
                flasher.run_vivado_jtag(
                    mode="program",
                    bitstream_path=args.file,
                    flash_part=spi_part,
                )
    except Exception as exc:
        print(f"\n[FATAL] {exc}", file=sys.stderr)
        sys.exit(1)
