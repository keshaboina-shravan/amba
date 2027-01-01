// Lesson 3: a counter, and a small test that drives it.

// ---- the design ----
module counter (
  input  logic       clk,
  input  logic       rst_n,     // n means active low: 0 is reset
  output logic [3:0] count
);
  always_ff @(posedge clk or negedge rst_n)
    if (!rst_n) count <= 4'd0;
    else        count <= count + 4'd1;
endmodule

// ---- the test ----
module tb;
  logic clk = 0, rst_n = 0;
  logic [3:0] count;

  counter dut (.clk, .rst_n, .count);

  always #5 clk = ~clk;         // one clock cycle every 10 time units

  function void show();
    $display("time %2d   rst_n %b   count %0d", $time, rst_n, count);
  endfunction

  initial begin
    repeat (2) begin @(negedge clk); show(); end
    rst_n = 1;                  // let go of reset
    repeat (4) begin @(negedge clk); show(); end
    $finish;
  end
endmodule
