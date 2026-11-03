import React, { useState } from "react";
import { BookOpen, Search, Copy, Check, ChevronRight, ChevronDown, Code, ArrowRight } from "lucide-react";

export interface TemplateItem {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  description: string;
  snippet: string;
  language: "verilog" | "xdc" | "systemverilog";
}

export const VIVADO_TEMPLATES: TemplateItem[] = [
  // 7-Series Primitive Instantiations
  {
    id: "prim_bufg",
    name: "BUFG — Global Clock Buffer",
    category: "Device Primitives (7-Series)",
    subCategory: "Clock Buffers",
    language: "verilog",
    description: "Connects a clock input signal to dedicated low-skew global clock distribution spines.",
    snippet: `// BUFG: Global Clock Simple Buffer
// 7 Series
BUFG BUFG_inst (
   .O(clk_out), // 1-bit output: Clock output
   .I(clk_in)   // 1-bit input: Clock input
);`,
  },
  {
    id: "prim_fdre",
    name: "FDRE — D Flip-Flop with Sync Reset & CE",
    category: "Device Primitives (7-Series)",
    subCategory: "Registers & Flip-Flops",
    language: "verilog",
    description: "Standard 7-Series D flip-flop with clock enable and synchronous active-high reset.",
    snippet: `// FDRE: D Flip-Flop with Clock Enable and Synchronous Reset
// 7 Series
FDRE #(
   .INIT(1'b0) // Initial value of register (1'b0 or 1'b1)
) FDRE_inst (
   .Q(q_out),   // 1-bit Data output
   .C(clk),     // 1-bit Clock input
   .CE(ce),     // 1-bit Clock enable input
   .R(rst),     // 1-bit Synchronous reset input
   .D(d_in)     // 1-bit Data input
);`,
  },
  {
    id: "prim_lut6",
    name: "LUT6 — 6-Input Look-Up Table",
    category: "Device Primitives (7-Series)",
    subCategory: "Logic Elements",
    language: "verilog",
    description: "Basic 6-input truth table building block of 7-Series slices.",
    snippet: `// LUT6: 6-input Look-Up Table
// 7 Series
LUT6 #(
   .INIT(64'h8000000000000000) // 64-bit truth table hex value
) LUT6_inst (
   .O(out),   // LUT general output
   .I0(in0),  // LUT input
   .I1(in1),  // LUT input
   .I2(in2),  // LUT input
   .I3(in3),  // LUT input
   .I4(in4),  // LUT input
   .I5(in5)   // LUT input
);`,
  },
  {
    id: "prim_carry4",
    name: "CARRY4 — Fast Carry Logic with Look Ahead",
    category: "Device Primitives (7-Series)",
    subCategory: "Arithmetic",
    language: "verilog",
    description: "Dedicated fast look-ahead carry chain logic for high-speed adders and counters.",
    snippet: `// CARRY4: Fast Carry Logic Component
// 7 Series
CARRY4 CARRY4_inst (
   .CO(co),         // 4-bit carry out
   .O(o),           // 4-bit carry chain XOR data out
   .CI(ci),         // 1-bit carry in from previous stage
   .CYINIT(cyinit), // 1-bit carry init (0 or 1)
   .DI(di),         // 4-bit carry-MUX data in
   .S(s)            // 4-bit carry-MUX select
);`,
  },
  {
    id: "prim_ramb36e1",
    name: "RAMB36E1 — 36Kb True Dual-Port Block RAM",
    category: "Device Primitives (7-Series)",
    subCategory: "Memory Elements",
    language: "verilog",
    description: "True dual-port 36 Kbit embedded block RAM tile with built-in FIFO and ECC logic.",
    snippet: `// RAMB36E1: 36K-bit Configurable Synchronous Block RAM
// 7 Series
RAMB36E1 #(
   .DOA_REG(0),
   .DOB_REG(0),
   .RAM_MODE("TDP"),
   .READ_WIDTH_A(36),
   .READ_WIDTH_B(36),
   .WRITE_WIDTH_A(36),
   .WRITE_WIDTH_B(36)
) RAMB36E1_inst (
   .DOADO(dout_a),
   .DOBDO(dout_b),
   .ADDRARDADDR(addr_a),
   .ADDRBWRADDR(addr_b),
   .CLKARDCLK(clk_a),
   .CLKBWRCLK(clk_b),
   .DIADI(din_a),
   .DIBDI(din_b),
   .ENARDEN(en_a),
   .ENBWREN(en_b),
   .WEA(we_a),
   .WEBWE(we_b)
);`,
  },
  {
    id: "prim_dsp48e1",
    name: "DSP48E1 — 25x18 Multiply-Accumulate Slice",
    category: "Device Primitives (7-Series)",
    subCategory: "Arithmetic & DSP",
    language: "verilog",
    description: "High performance 25 x 18 multiplier with 48-bit accumulator and pre-adder.",
    snippet: `// DSP48E1: 48-bit Multi-Function Arithmetic Block
// 7 Series
DSP48E1 #(
   .ALUMODEREG(1),
   .AREG(1),
   .BREG(1),
   .CREG(1),
   .MREG(1),
   .PREG(1)
) DSP48E1_inst (
   .P(p_out),     // 48-bit output: Primary data output
   .A(a_in),      // 30-bit input: A data input
   .B(b_in),      // 18-bit input: B data input
   .C(c_in),      // 48-bit input: C data input
   .CLK(clk),     // 1-bit input: Clock input
   .OPMODE(opmode)// 7-bit input: Operation mode input
);`,
  },

  // Synthesis Attributes
  {
    id: "attr_keep",
    name: "(* keep = \"true\" *) — Prevent Optimization",
    category: "Synthesis Attributes",
    subCategory: "Netlist Preservation",
    language: "verilog",
    description: "Prevents synthesis from optimizing away or absorbing a wire during technology mapping.",
    snippet: `(* keep = "true" *) wire [15:0] debug_bus;`,
  },
  {
    id: "attr_dont_touch",
    name: "(* dont_touch = \"true\" *) — Protect Hierarchical Boundary",
    category: "Synthesis Attributes",
    subCategory: "Netlist Preservation",
    language: "verilog",
    description: "Prevents boundary optimization and keeps the instance or signal intact for debugging.",
    snippet: `(* dont_touch = "true" *) reg [31:0] state_reg;`,
  },
  {
    id: "attr_async_reg",
    name: "(* async_reg = \"true\" *) — Metastability Synchronizer",
    category: "Synthesis Attributes",
    subCategory: "CDC / Clock Domain Crossing",
    language: "verilog",
    description: "Informs Vivado router to place synchronization flip-flops in the same slice to minimize MTBF.",
    snippet: `(* async_reg = "true" *) reg sync_stage1, sync_stage2;
always @(posedge clk) begin
    sync_stage1 <= async_input;
    sync_stage2 <= sync_stage1;
end`,
  },
  {
    id: "attr_ram_style",
    name: "(* ram_style = \"block\" *) — Force Block RAM",
    category: "Synthesis Attributes",
    subCategory: "RAM Inference",
    language: "verilog",
    description: "Forces Vivado synthesis to infer dedicated BRAM instead of distributed LUTRAM.",
    snippet: `(* ram_style = "block" *) reg [15:0] memory [0:1023];`,
  },

  // XDC Timing Constraints
  {
    id: "xdc_clock_primary",
    name: "create_clock — Primary System Clock",
    category: "XDC Constraints",
    subCategory: "Timing Constraints",
    language: "xdc",
    description: "Defines a 100 MHz primary clock on the physical oscillator input pin.",
    snippet: `## 100 MHz System Clock Constraint
create_clock -period 10.000 -name sys_clk_pin -waveform {0.000 5.000} -add [get_ports clk]`,
  },
  {
    id: "xdc_input_delay",
    name: "set_input_delay — Input Pad Timing Margin",
    category: "XDC Constraints",
    subCategory: "Timing Constraints",
    language: "xdc",
    description: "Constrains data arrival times from external chips relative to the clock.",
    snippet: `## External input delay constraints
set_input_delay -clock [get_clocks sys_clk_pin] -max 3.000 [get_ports data_in[*]]
set_input_delay -clock [get_clocks sys_clk_pin] -min 0.500 [get_ports data_in[*]]`,
  },
  {
    id: "xdc_false_path",
    name: "set_false_path — Async CDC / Static Inputs",
    category: "XDC Constraints",
    subCategory: "Timing Constraints",
    language: "xdc",
    description: "Excludes asynchronous static configuration switches or reset buttons from timing checks.",
    snippet: `## Asynchronous input false paths (switches, buttons)
set_false_path -from [get_ports {btnC btnU btnD btnL btnR}]
set_false_path -from [get_ports {sw[*]}]`,
  },
  {
    id: "xdc_pin_config",
    name: "PACKAGE_PIN & IOSTANDARD — Pin Assignment",
    category: "XDC Constraints",
    subCategory: "Physical Constraints",
    language: "xdc",
    description: "Standard Artix-7 Basys 3 clock and CFGBVS package constraints.",
    snippet: `## Clock signal
set_property PACKAGE_PIN W5 [get_ports clk]
set_property IOSTANDARD LVCMOS33 [get_ports clk]

## Configuration voltages
set_property CFGBVS VCCO [current_design]
set_property CONFIG_VOLTAGE 3.3 [current_design]`,
  },
];

interface LanguageTemplatesViewerProps {
  onInsertCode?: (codeSnippet: string) => void;
}

export const LanguageTemplatesViewer: React.FC<LanguageTemplatesViewerProps> = ({ onInsertCode }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateItem>(VIVADO_TEMPLATES[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  const toggleCategory = (cat: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const filteredTemplates = VIVADO_TEMPLATES.filter((tpl) => {
    const q = searchQuery.toLowerCase();
    return (
      tpl.name.toLowerCase().includes(q) ||
      tpl.category.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q) ||
      (tpl.subCategory && tpl.subCategory.toLowerCase().includes(q))
    );
  });

  const categories = Array.from(new Set(filteredTemplates.map((t) => t.category)));

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedTemplate.snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    if (onInsertCode) {
      onInsertCode(selectedTemplate.snippet);
    }
  };

  return (
    <div
      className="flex h-full w-full overflow-hidden select-none text-[12px]"
      style={{
        backgroundColor: "var(--bg-surface)",
        color: "var(--text-main)",
      }}
    >
      {/* Left Column: Template Tree Navigation */}
      <div
        className="w-[280px] flex flex-col border-r shrink-0"
        style={{
          borderColor: "var(--border-main)",
          backgroundColor: "var(--bg-header)",
        }}
      >
        {/* Search header */}
        <div className="p-2 border-b" style={{ borderColor: "var(--border-main)" }}>
          <div className="flex items-center gap-1.5 px-2 py-1 bg-[var(--bg-surface)] border rounded-[2px]" style={{ borderColor: "var(--border-main)" }}>
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search Vivado Templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none text-[11px] w-full text-[var(--text-main)] placeholder-[var(--text-muted)]"
            />
          </div>
        </div>

        {/* Tree List */}
        <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
          {categories.map((cat) => {
            const isCollapsed = collapsedCategories[cat];
            const items = filteredTemplates.filter((t) => t.category === cat);
            return (
              <div key={cat} className="space-y-0.5">
                <button
                  onClick={() => toggleCategory(cat)}
                  className="w-full flex items-center justify-between px-2 py-1 text-left font-bold text-[11px] hover:bg-[var(--bg-hover)] rounded-[2px]"
                >
                  <span className="truncate">{cat}</span>
                  {isCollapsed ? <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" /> : <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />}
                </button>

                {!isCollapsed && (
                  <div className="pl-2 space-y-0.5">
                    {items.map((item) => {
                      const isSelected = selectedTemplate.id === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setSelectedTemplate(item)}
                          className={`w-full flex items-center gap-1.5 px-2 py-1 text-left rounded-[2px] transition-colors text-[11px] ${
                            isSelected
                              ? "bg-blue-600 text-white font-medium"
                              : "text-[var(--text-main)] hover:bg-[var(--bg-hover)]"
                          }`}
                        >
                          <Code className="w-3 h-3 shrink-0 opacity-70" />
                          <span className="truncate">{item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column: Code Snippet & Action Bar */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[var(--bg-surface)]">
        {/* Template Header */}
        <div
          className="flex items-center justify-between px-4 py-2.5 border-b"
          style={{
            borderColor: "var(--border-main)",
            backgroundColor: "var(--bg-header)",
          }}
        >
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-[13px] font-bold text-[var(--text-main)]">{selectedTemplate.name}</h2>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 uppercase">
                {selectedTemplate.language}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{selectedTemplate.description}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[11px] transition-colors"
              style={{ borderColor: "var(--border-main)" }}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[var(--text-secondary)]" />}
              <span>{copied ? "Copied!" : "Copy Code"}</span>
            </button>

            {onInsertCode && (
              <button
                onClick={handleInsert}
                className="flex items-center gap-1 px-3 py-1 rounded-[2px] bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium transition-colors"
              >
                <span>Insert at Cursor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Code Preview Pane */}
        <div className="flex-1 overflow-auto p-4 font-mono text-[11.5px] leading-relaxed bg-[var(--bg-surface)]">
          <pre className="p-3 rounded-[2px] border bg-[var(--bg-code)] text-[var(--text-main)] overflow-x-auto whitespace-pre selection:bg-blue-500 selection:text-white" style={{ borderColor: "var(--border-main)" }}>
            <code>{selectedTemplate.snippet}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
