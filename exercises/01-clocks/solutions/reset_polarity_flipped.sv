// Fix one line so that the checker prints PASS.
// The counter should sit at 0 during reset, then count 1, 2, 3.

// ---- the design ----
module counter (
  input  logic       HCLK,
  input  logic       HRESETn,
  output logic [3:0] count
);
  always_ff @(posedge HCLK or negedge HRESETn)
    if (!HRESETn) count <= 4'd0;
    else count <= count + 4'd1;
endmodule

// ---- the checker: leave this part alone ----
module tb;
  logic HCLK = 0, HRESETn = 1;
  logic [3:0] count;
  int bad = 0;

  counter dut (.HCLK, .HRESETn, .count);

  always #5 HCLK = ~HCLK;

  task expect_count(input logic [3:0] want);
    @(negedge HCLK);
    if (count !== want) begin
      bad++;
      $display("  HRESETn=%b  count is %0d, expected %0d", HRESETn, count, want);
    end
  endtask

  initial begin
    repeat (2) @(negedge HCLK);
    HRESETn = 0;
    expect_count(0);
    expect_count(0);
    HRESETn = 1;
    expect_count(1);
    expect_count(2);
    expect_count(3);
    if (bad == 0) $display("PASS");
    else          $display("FAIL: %0d of 5 checks", bad);
    $finish;
  end
endmodule
