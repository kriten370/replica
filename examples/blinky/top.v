`timescale 1ns / 1ps

// =============================================================================
// Blinky Top Module for Digilent Basys 3 (xc7a35tcpg236-1)
// =============================================================================

module top (
    input  wire       clk,
    input  wire       btnC,
    input  wire [3:0] sw,
    output wire [3:0] led
);
    reg [27:0] counter = 28'd0;

    always @(posedge clk) begin
        if (btnC)
            counter <= 28'd0;
        else
            counter <= counter + 1'b1;
    end

    assign led[0] = counter[24] & sw[0];
    assign led[1] = counter[25] & sw[1];
    assign led[2] = counter[26] & sw[2];
    assign led[3] = counter[27] & sw[3];

endmodule
