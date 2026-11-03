#!/usr/bin/env python3
"""
inspect_pe_symbols.py — Inspects PE headers, export tables, and Tcl hooks in Vivado librdi_*.dll files.
Part of VivadoLite Studio REA Introspection Suite.
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Any

try:
    import pefile
except ImportError:
    print("[ERROR] 'pefile' library is required. Run 'pip install pefile'.", file=sys.stderr)
    sys.exit(1)


def inspect_dll(dll_path: str, extract_strings: bool = True, max_exports: int = 100) -> Dict[str, Any]:
    path = Path(dll_path)
    if not path.exists():
        raise FileNotFoundError(f"DLL not found: {dll_path}")

    print(f"[*] Analyzing PE structure of: {path.name} ({path.stat().st_size / (1024*1024):.2f} MB)...")
    pe = pefile.PE(str(path), fast_load=True)
    pe.parse_data_directories(directories=[
        pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_EXPORT'],
        pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_IMPORT'],
    ])

    results: Dict[str, Any] = {
        "dll_name": path.name,
        "size_bytes": path.stat().st_size,
        "machine": hex(pe.FILE_HEADER.Machine),
        "timestamp": pe.FILE_HEADER.TimeDateStamp,
        "sections": [],
        "exports": {
            "total_count": 0,
            "sample_exports": [],
            "tcl_related_exports": [],
        },
        "imports": {},
        "interesting_strings": [],
    }

    # 1. Section Headers
    for section in pe.sections:
        name = section.Name.decode('utf-8', errors='ignore').strip('\x00')
        results["sections"].append({
            "name": name,
            "virtual_size": section.Misc_VirtualSize,
            "virtual_address": hex(section.VirtualAddress),
            "raw_size": section.SizeOfRawData,
        })

    # 2. Export Directory
    if hasattr(pe, 'DIRECTORY_ENTRY_EXPORT'):
        exp_symbols = pe.DIRECTORY_ENTRY_EXPORT.symbols
        results["exports"]["total_count"] = len(exp_symbols)
        for sym in exp_symbols:
            if sym.name:
                sym_name = sym.name.decode('utf-8', errors='ignore')
                if len(results["exports"]["sample_exports"]) < max_exports:
                    results["exports"]["sample_exports"].append({
                        "ordinal": sym.ordinal,
                        "name": sym_name,
                        "address": hex(pe.OPTIONAL_HEADER.ImageBase + sym.address),
                    })
                if any(k in sym_name.lower() for k in ["tcl", "rdi", "synth", "place", "route", "hw", "jtag", "program"]):
                    results["exports"]["tcl_related_exports"].append(sym_name)

    # 3. Import Directory
    if hasattr(pe, 'DIRECTORY_ENTRY_IMPORT'):
        for entry in pe.DIRECTORY_ENTRY_IMPORT:
            dll_name = entry.dll.decode('utf-8', errors='ignore')
            imports_list = []
            for imp in entry.imports[:20]:
                if imp.name:
                    imports_list.append(imp.name.decode('utf-8', errors='ignore'))
            results["imports"][dll_name] = {
                "count": len(entry.imports),
                "sample": imports_list,
            }

    # 4. Extract targeted strings from raw file if requested
    if extract_strings:
        print("[*] Scanning for internal Tcl hooks, commands and RDI namespaces...")
        with open(path, "rb") as f:
            data = f.read()

        patterns = [
            rb'rdi::[a-zA-Z0-9_:]+',
            rb'Tcl_CreateObjCommand',
            rb'(?:synth|opt|place|phys_opt|route|write_bitstream|report_)[a-zA-Z0-9_]+',
            rb'(?:open_hw_|connect_hw_|program_hw_)[a-zA-Z0-9_]+',
        ]
        found = set()
        for p in patterns:
            for match in re.finditer(p, data):
                found.add(match.group(0).decode('utf-8', errors='ignore'))
        results["interesting_strings"] = sorted(list(found))[:100]

    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Inspect Vivado PE DLL Symbols")
    parser.add_argument("dll", help="Path to librdi_*.dll file")
    parser.add_argument("--out", "-o", default="", help="Output JSON path")
    args = parser.parse_args()

    data = inspect_dll(args.dll)
    out_json = json.dumps(data, indent=2)
    if args.out:
        Path(args.out).write_text(out_json, encoding="utf-8")
        print(f"[+] Output written to {args.out}")
    else:
        print(f"DLL: {data['dll_name']} | Exports: {data['exports']['total_count']} | Imports: {len(data['imports'])}")
        print(f"Tcl-related Exports: {len(data['exports']['tcl_related_exports'])}")
        print(f"Interesting Strings Found: {len(data['interesting_strings'])}")
        if data["interesting_strings"]:
            print("Sample Strings:", data["interesting_strings"][:10])
