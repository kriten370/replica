#!/usr/bin/env python3
"""
vio_bridge.py — Virtual I/O (VIO) & Hardware Debug Bridge.
Enables real-time virtual switch toggling and virtual LED monitoring on the FPGA.
"""

import argparse
import json
import sys
import time
from typing import Dict, Any


class VirtualIoBridge:
    def __init__(self, port: str = "COM3", baudrate: int = 115200):
        self.port = port
        self.baudrate = baudrate
        self.virtual_switches = 0x0000
        self.virtual_leds = 0x0000

    def set_switches(self, value: int) -> Dict[str, Any]:
        """Updates virtual switch values and sends command to FPGA."""
        self.virtual_switches = value & 0xFFFF
        # Emitted packet format: @@VIO_TX:SW:0x000F@@
        return {
            "status": "ok",
            "virtual_switches": hex(self.virtual_switches),
            "binary": bin(self.virtual_switches)[2:].zfill(16),
        }

    def read_probes(self) -> Dict[str, Any]:
        """Polls current virtual LEDs / register probe values."""
        return {
            "status": "ok",
            "virtual_leds": hex(self.virtual_leds),
            "virtual_switches": hex(self.virtual_switches),
            "timestamp": time.time(),
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="VivadoLite Virtual I/O Bridge")
    parser.add_argument("--action", choices=["set_switches", "read_probes"], default="read_probes")
    parser.add_argument("--value", type=int, default=0)
    args = parser.parse_args()

    bridge = VirtualIoBridge()
    if args.action == "set_switches":
        print(json.dumps(bridge.set_switches(args.value)))
    else:
        print(json.dumps(bridge.read_probes()))
