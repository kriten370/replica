#!/usr/bin/env python3
"""
bitstream_parser.py — Xilinx .bit binary file header & packet frame inspector.
Extracts design name, part ID, timestamp, sync-word detection, and frame statistics.
"""

import argparse
import json
import struct
import sys
from pathlib import Path
from typing import Dict, Any


def parse_bitstream(file_path: str) -> Dict[str, Any]:
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"Bitstream file not found: {file_path}")

    with open(path, "rb") as f:
        data = f.read()

    file_size = len(data)
    info: Dict[str, Any] = {
        "file_name": path.name,
        "file_size_bytes": file_size,
        "file_size_kb": round(file_size / 1024, 2),
        "design_name": "Unknown",
        "part_name": "Unknown",
        "build_date": "Unknown",
        "build_time": "Unknown",
        "raw_data_length": 0,
        "sync_word_found": False,
        "sync_word_offset": None,
        "type1_packets_count": 0,
        "type2_packets_count": 0,
    }

    offset = 0

    # Read dummy / header prefix (usually 13 bytes)
    if len(data) > 13:
        offset = 13

    # Parse key-value header tags ('a' through 'e')
    while offset < len(data):
        tag = data[offset:offset+1]
        offset += 1

        if tag == b'a':  # Design name
            length = struct.unpack(">H", data[offset:offset+2])[0]
            offset += 2
            info["design_name"] = data[offset:offset+length].decode("ascii", errors="ignore").rstrip("\x00")
            offset += length
        elif tag == b'b':  # Part name
            length = struct.unpack(">H", data[offset:offset+2])[0]
            offset += 2
            info["part_name"] = data[offset:offset+length].decode("ascii", errors="ignore").rstrip("\x00")
            offset += length
        elif tag == b'c':  # Date
            length = struct.unpack(">H", data[offset:offset+2])[0]
            offset += 2
            info["build_date"] = data[offset:offset+length].decode("ascii", errors="ignore").rstrip("\x00")
            offset += length
        elif tag == b'd':  # Time
            length = struct.unpack(">H", data[offset:offset+2])[0]
            offset += 2
            info["build_time"] = data[offset:offset+length].decode("ascii", errors="ignore").rstrip("\x00")
            offset += length
        elif tag == b'e':  # Raw bitstream data length
            if offset + 4 <= len(data):
                raw_len = struct.unpack(">I", data[offset:offset+4])[0]
                offset += 4
                info["raw_data_length"] = raw_len
                break
        else:
            # Reached data start or unexpected header
            break

    # Look for Sync Word: 0xAA995566
    sync_idx = data.find(b"\xaa\x99\x55\x66", offset)
    if sync_idx != -1:
        info["sync_word_found"] = True
        info["sync_word_offset"] = hex(sync_idx)

        # Inspect basic packet stream following sync word
        idx = sync_idx + 4
        type1_cnt = 0
        type2_cnt = 0
        while idx + 4 <= len(data):
            word = struct.unpack(">I", data[idx:idx+4])[0]
            header_type = (word >> 29) & 0x07
            if header_type == 1:
                type1_cnt += 1
            elif header_type == 2:
                type2_cnt += 1
            idx += 4
            if type1_cnt + type2_cnt > 500000:
                break
        info["type1_packets_count"] = type1_cnt
        info["type2_packets_count"] = type2_cnt

    return info


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Xilinx .bit File Inspector")
    parser.add_argument("bitfile", help="Path to .bit file")
    parser.add_argument("--out", "-o", default="", help="Optional JSON output path")
    args = parser.parse_args()

    try:
        res = parse_bitstream(args.bitfile)
        out_str = json.dumps(res, indent=2)
        if args.out:
            Path(args.out).write_text(out_str, encoding="utf-8")
        print(out_str)
    except Exception as e:
        print(f"[ERROR] Failed to parse bitstream: {e}", file=sys.stderr)
        sys.exit(1)
