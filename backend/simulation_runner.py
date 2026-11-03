#!/usr/bin/env python3
"""
simulation_runner.py — Verilog Testbench Simulation & VCD Generator.
Supports both Vivado xsim (xvlog -> xelab -> xsim -tclbatch with log_vcd) and Icarus Verilog.
Emits @@FPGA_EVENT@@ progress updates.
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import List, Dict, Any

EVENT_PREFIX = "@@FPGA_EVENT@@"


def emit_event(stage: str, percent: int, message: str, data: Dict[str, Any] = None):
    d = data or {}
    print(f'{EVENT_PREFIX}{{"stage":"{stage}","percent":{percent},"message":"{message}","data":{json.dumps(d)}}}')
    sys.stdout.flush()


def run_cmd(cmd: List[str], cwd: str = None) -> str:
    use_shell = sys.platform == "win32"
    res = subprocess.run(cmd, capture_output=True, text=True, cwd=cwd, shell=use_shell)
    if res.returncode != 0:
        err_msg = res.stderr.strip() or res.stdout.strip()
        raise RuntimeError(f"Command failed (code {res.returncode}): {' '.join(cmd)}\n{err_msg}")
    return res.stdout


def simulate_iverilog(verilog_files: List[str], top_tb: str, output_vcd: str, work_dir: str = ".") -> None:
    emit_event("compile", 20, "Compiling RTL & testbench with Icarus Verilog...")
    Path(work_dir).mkdir(parents=True, exist_ok=True)
    vvp_file = os.path.join(work_dir, "sim.vvp")
    norm_vcd = str(Path(output_vcd).resolve()).replace("\\", "/")

    # Check if any input file already contains $dumpfile
    has_dumpfile = False
    for vf in verilog_files:
        try:
            content = Path(vf).read_text(encoding="utf-8", errors="ignore")
            if "$dumpfile" in content:
                has_dumpfile = True
                break
        except Exception:
            pass

    extra_files = []
    if not has_dumpfile:
        dump_hook = os.path.join(work_dir, "_vcd_dump_hook.v")
        Path(dump_hook).write_text(f"""
module _vcd_dump_hook;
  initial begin
    $dumpfile("{norm_vcd}");
    $dumpvars(0, {top_tb});
  end
endmodule
""", encoding="utf-8")
        extra_files.append(dump_hook)

    all_sources = [*verilog_files, *extra_files]
    run_cmd(["iverilog", "-g2012", "-o", vvp_file, *all_sources], cwd=work_dir)

    emit_event("simulate", 60, f"Executing simulation with vvp (dumping VCD to {norm_vcd})...")
    run_cmd(["vvp", vvp_file], cwd=work_dir)

    # Clean up temporary hook and binary
    for ef in extra_files:
        if os.path.exists(ef):
            os.remove(ef)
    if os.path.exists(vvp_file):
        os.remove(vvp_file)

    # If testbench dumped to default waves.vcd and output_vcd is different, copy it
    default_vcd = os.path.join(work_dir, "waves.vcd")
    if not os.path.exists(output_vcd) and os.path.exists(default_vcd):
        shutil.copy(default_vcd, output_vcd)


def simulate_vivado(verilog_files: List[str], top_tb: str, output_vcd: str, vivado_bin_dir: str = r"D:\Vivado\2023.2\bin", work_dir: str = ".") -> None:
    Path(work_dir).mkdir(parents=True, exist_ok=True)
    ext = ".bat" if sys.platform == "win32" else ""
    xvlog = os.path.join(vivado_bin_dir, f"xvlog{ext}")
    xelab = os.path.join(vivado_bin_dir, f"xelab{ext}")
    xsim  = os.path.join(vivado_bin_dir, f"xsim{ext}")

    if not os.path.exists(xvlog):
        raise FileNotFoundError(f"Vivado xvlog compiler not found at: {xvlog}")

    norm_sources = [str(Path(f).resolve()) for f in verilog_files]
    norm_vcd = str(Path(output_vcd).resolve()).replace("\\", "/")

    emit_event("compile", 25, "Compiling Verilog sources with xvlog...")
    run_cmd([xvlog, "-sv", *norm_sources], cwd=work_dir)

    snapshot = f"{top_tb}_snap"
    emit_event("elaborate", 55, f"Elaborating snapshot '{snapshot}' with xelab...")
    run_cmd([xelab, "--debug", "typical", "-top", top_tb, "-snapshot", snapshot, "-timescale", "1ns/1ps"], cwd=work_dir)

    # Run xsim with a Tcl script that dumps VCD via open_vcd / log_vcd / close_vcd
    tcl_dump = os.path.join(work_dir, "dump_waves.tcl")
    Path(tcl_dump).write_text(f"""open_vcd "{norm_vcd}"
log_vcd [get_objects -r *]
run all
close_vcd
exit
""", encoding="utf-8")

    emit_event("simulate", 80, "Running simulation snapshot with xsim -tclbatch...")
    run_cmd([xsim, snapshot, "-tclbatch", "dump_waves.tcl"], cwd=work_dir)

    if os.path.exists(tcl_dump):
        os.remove(tcl_dump)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Verilog Testbench Simulator")
    parser.add_argument("--engine", choices=["iverilog", "vivado"], default="vivado")
    parser.add_argument("--files", nargs="+", required=True, help="RTL and testbench source files")
    parser.add_argument("--top", required=True, help="Top-level testbench module name")
    parser.add_argument("--vcd", default="waves.vcd", help="Output VCD path")
    parser.add_argument("--vivado-bin-dir", default=r"D:\Vivado\2023.2\bin")
    parser.add_argument("--work-dir", default=".")
    args = parser.parse_args()

    try:
        emit_event("init", 5, f"Initializing simulation using {args.engine} engine...")
        if args.engine == "iverilog":
            simulate_iverilog(args.files, args.top, args.vcd, args.work_dir)
        else:
            simulate_vivado(args.files, args.top, args.vcd, args.vivado_bin_dir, args.work_dir)

        emit_event("complete", 100, f"Simulation completed! Waveform dumped to {args.vcd}", {"vcd": args.vcd})
        print(f"\n[+] VCD generated successfully: {args.vcd}")
    except Exception as e:
        emit_event("error", 0, f"Simulation error: {e}")
        print(f"[ERROR] {e}", file=sys.stderr)
        sys.exit(1)
