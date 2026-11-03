# =============================================================================
# flash_fpga.tcl — Headless Vivado JTAG Auto-Discovery & Programming Script
# Usage:
#   vivado.bat -mode batch -nojournal -nolog -notrace -source flash_fpga.tcl \
#              -tclargs <scan|program> <bit_or_bin_path> [spi_flash_part] [hw_server_url]
# Emits real-time JSON events formatted as: @@FPGA_EVENT@@{...}
# =============================================================================

proc emit_event {stage percent message {extra_json "{}"}} {
    puts "@@FPGA_EVENT@@{\"stage\":\"$stage\",\"percent\":$percent,\"message\":\"$message\",\"data\":$extra_json}"
    flush stdout
}

proc fail_and_exit {message} {
    regsub -all {"} $message {\\"} safe_msg
    emit_event "error" 0 $safe_msg
    catch {close_hw_target}
    catch {disconnect_hw_server}
    catch {close_hw_manager}
    exit 1
}

set mode           [expr {$argc >= 1 ? [lindex $argv 0] : "scan"}]
set bitstream      [expr {$argc >= 2 ? [file normalize [lindex $argv 1]] : ""}]
set flash_part     [expr {$argc >= 3 ? [lindex $argv 2] : ""}]
set hw_server_url  [expr {$argc >= 4 ? [lindex $argv 3] : "localhost:3121"}]

emit_event "init" 5 "Initializing Vivado Hardware Manager..."

if {[catch {open_hw_manager} err]} {
    fail_and_exit "Failed to open Hardware Manager: $err"
}

emit_event "connect" 15 "Connecting to hw_server at $hw_server_url..."
if {[catch {connect_hw_server -url $hw_server_url -allow_non_jtag} err]} {
    fail_and_exit "Could not connect to hw_server ($hw_server_url). Ensure hw_server is running: $err"
}

set targets [get_hw_targets]
if {[llength $targets] == 0} {
    fail_and_exit "No JTAG hardware targets detected. Check USB cable and board power."
}

set selected_target [lindex $targets 0]
emit_event "target_open" 25 "Opening JTAG target: $selected_target"
if {[catch {open_hw_target $selected_target} err]} {
    fail_and_exit "Failed to open JTAG target $selected_target: $err"
}

set all_devices [get_hw_devices]
if {[llength $all_devices] == 0} {
    fail_and_exit "JTAG target opened, but no devices were found on the JTAG chain."
}

# Filter out ARM DAP taps on Zynq/ZynqMP so we select the programmable FPGA fabric
set fpga_device ""
set device_names {}
foreach dev $all_devices {
    set dname [get_property PART $dev]
    lappend device_names "\"$dev ($dname)\""
    if {![string match "*arm_dap*" $dev] && ![string match "*dummy*" $dev] && $fpga_device eq ""} {
        set fpga_device $dev
    }
}

if {$fpga_device eq ""} {
    set fpga_device [lindex $all_devices 0]
}

current_hw_device $fpga_device
refresh_hw_device -update_hw_probes false $fpga_device
set part_name [get_property PART $fpga_device]
set device_json "\[[join $device_names ,]\]"

emit_event "device_detected" 35 "Detected FPGA device: $fpga_device (Part: $part_name)" \
    "{\"target\":\"$selected_target\",\"device\":\"$fpga_device\",\"part\":\"$part_name\",\"chain\":$device_json}"

# In 'scan' mode, report detected hardware and exit cleanly
if {$mode eq "scan"} {
    emit_event "complete" 100 "Hardware scan complete." \
        "{\"target\":\"$selected_target\",\"device\":\"$fpga_device\",\"part\":\"$part_name\"}"
    close_hw_target
    disconnect_hw_server
    close_hw_manager
    exit 0
}

# Validate bitstream file for 'program' mode
if {$bitstream eq "" || ![file exists $bitstream]} {
    fail_and_exit "Bitstream file not found: $bitstream"
}

set ext [string tolower [file extension $bitstream]]

# =============================================================================
# PATH A: Direct Volatile SRAM Programming (.bit, or .bin without SPI flash part)
# =============================================================================
if {$flash_part eq "" || $ext eq ".bit"} {
    emit_event "configure" 45 "Assigning bitstream [file tail $bitstream] to $fpga_device..."
    set_property PROGRAM.FILE $bitstream $fpga_device
    set_property PROBES.FILE {} $fpga_device
    set_property FULL_PROBES.FILE {} $fpga_device

    emit_event "programming_sram" 60 "Flashing bitstream to FPGA SRAM over JTAG..."
    if {[catch {program_hw_devices $fpga_device} err]} {
        fail_and_exit "SRAM programming failed: $err"
    }

    emit_event "verifying" 90 "Refreshing device status..."
    refresh_hw_device $fpga_device
    set done_status [get_property REGISTER.IR.BIT5_DONE $fpga_device]

    emit_event "complete" 100 "FPGA SRAM programmed successfully (DONE=$done_status)." \
        "{\"mode\":\"sram\",\"device\":\"$fpga_device\",\"file\":\"$bitstream\",\"done\":\"$done_status\"}"

# =============================================================================
# PATH B: Non-Volatile SPI/BPI Configuration Flash Programming (.bin / .mcs)
# =============================================================================
} else {
    emit_event "configure_flash" 45 "Configuring SPI Flash ($flash_part) for $fpga_device..."
    if {[catch {
        set cfgmem_part [lindex [get_cfgmem_parts $flash_part] 0]
        if {$cfgmem_part eq ""} {
            error "Unknown SPI flash part '$flash_part'. Run get_cfgmem_parts in Vivado to list valid parts."
        }
        set cfgmem [create_hw_cfgmem -hw_device $fpga_device $cfgmem_part]
        set_property PROGRAM.BLANK_CHECK 0 $cfgmem
        set_property PROGRAM.ERASE 1 $cfgmem
        set_property PROGRAM.CFG_PROGRAM 1 $cfgmem
        set_property PROGRAM.VERIFY 1 $cfgmem
        set_property PROGRAM.CHECKSUM 0 $cfgmem
        set_property PROGRAM.ADDRESS_RANGE {use_file} $cfgmem
        set_property PROGRAM.FILES [list $bitstream] $cfgmem
        set_property PROGRAM.PRM_FILE {} $cfgmem
    } err]} {
        fail_and_exit "Failed to configure SPI Flash object: $err"
    }

    emit_event "bridge_load" 55 "Loading JTAG-to-SPI indirect programming bridge into FPGA..."
    if {[catch {
        create_hw_bitstream -hw_device $fpga_device [get_property PROGRAM.HW_CFGMEM_BITFILE $fpga_device]
        program_hw_devices $fpga_device
        refresh_hw_device $fpga_device
    } err]} {
        fail_and_exit "Failed to load JTAG-to-SPI bridge bitstream: $err"
    }

    emit_event "programming_flash" 70 "Erasing, writing, and verifying SPI Flash ($flash_part)..."
    if {[catch {program_hw_cfgmem -hw_cfgmem $cfgmem} err]} {
        fail_and_exit "SPI Flash programming failed: $err"
    }

    emit_event "booting_from_flash" 92 "Triggering FPGA boot from SPI Flash..."
    catch {boot_hw_device $fpga_device}

    emit_event "complete" 100 "SPI Flash programmed and verified successfully." \
        "{\"mode\":\"spi_flash\",\"device\":\"$fpga_device\",\"flash_part\":\"$flash_part\",\"file\":\"$bitstream\"}"
}

close_hw_target
disconnect_hw_server
close_hw_manager
exit 0
