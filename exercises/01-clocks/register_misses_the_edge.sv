// Fix one line so that the checker prints PASS.
// When take is high at a clock edge, q should copy data at that same edge.

// ---- the design ----
module keeper (
  input  logic       HCLK,
  input  logic       take,
  input  logic [7:0] data,
  output logic [7:0] q
);
  logic take_last;
  always_ff @(posedge HCLK) take_last <= take;

  always_ff @(posedge HCLK)
    if (take_last) q <= data;
endmodule

// ---- the checker: leave this part alone ----
module tb;
  logic HCLK = 0, take = 0;
  logic [7:0] data = 8'h00, q;
  int bad = 0;

  keeper dut (.HCLK, .take, .data, .q);

  always #5 HCLK = ~HCLK;

  // data is only on the wires for one cycle, then junk follows
  task send(input logic [7:0] x);
    @(negedge HCLK) take = 1; data = x;
    @(negedge HCLK) take = 0; data = 8'hEE;
    @(negedge HCLK);
    if (q !== x) begin
      bad++;
      $display("  sent %h, but q is %h", x, q);
    end
  endtask

  initial begin
    send(8'h41);
    send(8'h4B);
    send(8'h07);
    if (bad == 0) $display("PASS");
    else          $display("FAIL: %0d of 3 bytes", bad);
    $finish;
  end
endmodule
