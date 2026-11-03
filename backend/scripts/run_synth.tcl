# =============================================================================
# run_synth.tcl — Headless Vivado Non-Project Mode Synthesis Pipeline
# Usage:
#   vivado.bat -mode batch -nojournal -nolog -notrace -source run_synth.tcl \
#              -tclargs <part> <top_module> <output_dir> <xdc_path> <sources...>
# =============================================================================

proc emit_event {stage percent message {extra_json "{}"}} {
    puts "@@FPGA_EVENT@@{\"stage\":\"$stage\",\"percent\":$percent,\"message\":\"$message\",\"data\":$extra_json}"
    flush stdout
}

proc fail_and_exit {message} {
    regsub -all {"} $message {\\"} safe_msg
    emit_event "error" 0 $safe_msg
    exit 1
}

if {$argc < 3} {
    fail_and_exit "Usage: run_synth.tcl <part> <top_module> <output_dir> <xdc_path> <sources...>"
}

set part        [lindex $argv 0]
set top_module  [lindex $argv 1]
set out_dir     [file normalize [lindex $argv 2]]
set xdc_file    [lindex $argv 3]
set sources     [lrange $argv 4 end]

file mkdir $out_dir
file mkdir [file join $out_dir "reports"]

emit_event "synth_init" 5 "Starting synthesis for part $part (Top: $top_module)..."

# 1. Read RTL Sources
emit_event "read_sources" 15 "Reading [llength $sources] RTL source file(s)..."
foreach src $sources {
    set norm [file normalize $src]
    set ext  [string tolower [file extension $norm]]
    if {$ext eq ".v"} {
        if {[catch {read_verilog $norm} err]} { fail_and_exit "Failed reading Verilog $norm: $err" }
    } elseif {$ext eq ".sv"} {
        if {[catch {read_verilog -sv $norm} err]} { fail_and_exit "Failed reading SystemVerilog $norm: $err" }
    } elseif {$ext eq ".vhd" || $ext eq ".vhdl"} {
        if {[catch {read_vhdl $norm} err]} { fail_and_exit "Failed reading VHDL $norm: $err" }
    }
}

# 2. Read Constraints if present
if {$xdc_file ne "" && [file exists $xdc_file]} {
    emit_event "read_xdc" 25 "Reading timing and pin constraints: [file tail $xdc_file]..."
    if {[catch {read_xdc [file normalize $xdc_file]} err]} {
        fail_and_exit "Failed reading XDC: $err"
    }
}

# 3. Run Synthesis
emit_event "synth_running" 45 "Running synth_design (RTL elaboration & tech mapping)..."
if {[catch {
    synth_design -top $top_module -part $part -flatten_hierarchy rebuilt
} err]} {
    fail_and_exit "Synthesis failed: $err"
}

# 4. Generate Synthesis Utilization Report
set rpt_file [file join $out_dir "reports" "synth_utilization.rpt"]
emit_event "synth_report" 80 "Generating synthesis utilization report..."
report_utilization -file $rpt_file

# 5. Write Post-Synth Checkpoint
set synth_dcp [file join $out_dir "post_synth.dcp"]
emit_event "synth_dcp" 90 "Writing post-synthesis design checkpoint..."
write_checkpoint -force $synth_dcp

emit_event "complete" 100 "Synthesis completed successfully." \
    "{\"dcp\":\"[file normalize $synth_dcp]\",\"report\":\"[file normalize $rpt_file]\"}"

exit 0
