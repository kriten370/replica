# VivadoLite Studio (replica)

Modern clean-room desktop FPGA IDE for Xilinx Vivado and open-source FPGA toolchains.

## Overview

VivadoLite Studio brings a lightweight, responsive, and modern interface inspired by Vivado 2023.2 to FPGA developers. It combines a React + Vite + TypeScript frontend with a Python-powered EDA backend.

### Key Features

- **Code Editor Studio**: Monaco-powered RTL editing with Verilog, SystemVerilog, VHDL, and XDC syntax highlighting and language templates.
- **Pin Planner & Package Die Viewer**: Visual I/O planning, pin mapping, package ball grid array layout, and XDC constraint generation.
- **RTL Schematic Viewer**: Visual interactive elaboration and gate-level schematic viewer.
- **Waveform Viewer**: High-performance VCD/digital waveform visualization.
- **Implementation & Synthesis Dashboard**: Live utilization graphs, timing summary reports, and resource breakdown (LUT, FF, BRAM, DSP).
- **Hardware Manager & FPGA Flasher**: Device programming, JTAG target detection, bitstream flashing, and VIO bridge.
- **Virtual I/O (VIO) & Serial Terminal**: Real-time board debugging, virtual DIP switches, LEDs, and serial monitor.
- **IP Wizard**: Parameterized core generator for clock wizards, FIFO, memory controllers, and more.
- **Bitstream Inspector**: Header inspection, CRC verification, and target device identification.

---

## Architecture

- **Frontend**: React 18, TypeScript, Tailwind CSS, Monaco Editor, Lucide icons, Vite.
- **Backend**: Python server (`backend/server.py`) interfacing with Vivado CLI (`xvlog`, `xelab`, `xsim`, `vivado -mode batch`) and hardware flashing scripts (`openFPGALoader`, OpenOCD, Vivado hw_server).

---

## Getting Started

### 1. Frontend Setup

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Run backend server
python server.py
```

---

## Tech Stack

- **React 18** & **Vite**
- **TypeScript**
- **Tailwind CSS**
- **Monaco Editor** (`@monaco-editor/react`)
- **Python 3** (FastAPI / EDA script wrappers)
