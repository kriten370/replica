`timescale 1ns / 1ps

module top_tb;
    reg clk;
    reg btnC;
    reg [3:0] sw;
    wire [3:0] led;

    top uut (
        .clk(clk),
        .btnC(btnC),
        .sw(sw),
        .led(led)
    );

    initial begin
        clk = 0;
        forever #5 clk = ~clk;
    end

    initial begin
        $dumpfile("waves.vcd");
        $dumpvars(0, top_tb);
        btnC = 1;
        sw = 4'b0001;
        #20;
        btnC = 0;
        #100;
        sw = 4'b0010;
        #100;
        $finish;
    end
endmodule
