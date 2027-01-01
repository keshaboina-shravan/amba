# make run EX=reset_polarity_flipped        build and run one exercise
# make solution EX=reset_polarity_flipped   run the fixed version
# Build files go in exercises/build.
FILE = $(wildcard */$(EX).sv)
SOLN = $(wildcard */solutions/$(EX).sv)

run:
	@mkdir -p build && verilator --binary --quiet --top-module tb --Mdir build/$(EX) $(FILE)
	@build/$(EX)/Vtb

solution:
	@mkdir -p build && verilator --binary --quiet --top-module tb --Mdir build/$(EX)_fixed $(SOLN)
	@build/$(EX)_fixed/Vtb
