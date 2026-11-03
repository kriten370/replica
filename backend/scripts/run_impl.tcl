# =============================================================================
# run_impl.tcl — Headless Vivado Non-Project Mode Implementation Pipeline
# Usage:
#   vivado.bat -mode batch -nojournal -nolog -notrace -source run_impl.tcl \
#              -tclargs <part> <synth_dcp> <output_dir> [xdc_path]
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
    fail_and_exit "Usage: run_impl.tcl <part> <synth_dcp> <output_dir> [xdc_path]"
}

set part       [lindex $argv 0]
set synth_dcp  [file normalize [lindex $argv 1]]
set out_dir    [file normalize [lindex $argv 2]]
set xdc_file   [expr {$argc >= 4 ? [lindex $argv 3] : ""}]

set rpt_dir    [file join $out_dir "reports"]
file mkdir $out_dir
file mkdir $rpt_dir

emit_event "impl_init" 5 "Opening synthesized checkpoint: [file tail $synth_dcp]..."
if {[catch {open_checkpoint $synth_dcp} err]} {
    fail_and_exit "Failed opening checkpoint: $err"
}

# Apply additional XDC if provided
if {$xdc_file ne "" && [file exists $xdc_file]} {
    emit_event "impl_xdc" 12 "Reading supplementary constraint file: [file tail $xdc_file]..."
    catch {read_xdc [file normalize $xdc_file]}
}

# 1. Logic Optimization (opt_design)
emit_event "opt_design" 20 "Running opt_design (logic optimization & sweep)..."
if {[catch {opt_design} err]} {
    fail_and_exit "opt_design failed: $err"
}

# 2. Placement (place_design)
emit_event "place_design" 40 "Running place_design (analytical placer)..."
if {[catch {place_design} err]} {
    fail_and_exit "place_design failed: $err"
}

# Optional Physical Optimization
emit_event "phys_opt_design" 55 "Running phys_opt_design (timing optimization)..."
catch {phys_opt_design}

# 3. Routing (route_design)
emit_event "route_design" 70 "Running route_design (timing-driven router)..."
if {[catch {route_design} err]} {
    fail_and_exit "route_design failed: $err"
}

# 4. Signoff Reports
set timing_rpt [file join $rpt_dir "timing_summary.rpt"]
set util_rpt   [file join $rpt_dir "utilization.rpt"]

emit_event "reporting" 85 "Generating signoff timing and utilization reports..."
report_timing_summary -file $timing_rpt
report_utilization -file $util_rpt

# 5. Bitstream Generation
set bit_file [file join $out_dir "top.bit"]
set bin_file [file join $out_dir "top.bin"]

emit_event "write_bitstream" 92 "Generating bitstream (.bit and .bin for SPI Flash)..."
# Configure bitstream compression for faster flashing
catch {set_property BITSTREAM.GENERAL.COMPRESS TRUE [current_design]}

if {[catch {write_bitstream -force -bin_file $bit_file} err]} {
    fail_and_exit "write_bitstream failed: $err"
}

# Write final routed checkpoint
set post_route_dcp [file join $out_dir "post_route.dcp"]
catch {write_checkpoint -force $post_route_dcp}

emit_event "complete" 100 "Implementation and bitstream generation complete!" \
    "{\"bit\":\"[file normalize $bit_file]\",\"bin\":\"[file normalize $bin_file]\",\"timing\":\"[file normalize $timing_rpt]\",\"utilization\":\"[file normalize $util_rpt]\"}"

exit 0
