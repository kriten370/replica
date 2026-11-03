# =============================================================================
# synth_json.tcl — Yosys RTL Synthesis & JSON Netlist Exporter
# Usage: yosys -s synth_json.tcl -g top.v top_module_name [output_json]
# =============================================================================

set verilog_file [lindex $argv 0]
set top_module   [lindex $argv 1]
set json_output  [expr {$argc >= 3 ? [lindex $argv 2] : "netlist.json"}]

if {$verilog_file eq "" || $top_module eq ""} {
    puts "Usage: yosys -s synth_json.tcl <verilog_file> <top_module> [json_output]"
    exit 1
}

puts "Reading Verilog source: $verilog_file..."
read_verilog -sv $verilog_file

puts "Elaborating top module: $top_module..."
hierarchy -top $top_module

puts "Running generic synthesis optimizations (proc, flatten, opt)..."
proc
flatten
opt

puts "Mapping standard logic gates (techmap, opt)..."
techmap
opt

puts "Writing JSON netlist to $json_output..."
write_json $json_output

puts "Synthesis and JSON export completed successfully."
