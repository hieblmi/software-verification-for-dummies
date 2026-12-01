# Software Verification for Dummies

## Part 1 · How to read a proof in Lean

Eight divided by two gives four. Eight divided by zero gives an error. If an AI assistant says it has proved division works, which of those promises did it check?

**[Read the six-page tutorial](TUTORIAL.md)** · **[Open the illustrated PDF](software-verification-for-dummies.pdf)**

Follow the same two calls through a Go calculator, a Lean proof, and a broken calculator that still passes the first proof. Everything you need to follow the example is on the page.

The repository includes [the Go calculator](calc.go), [its tests](calc_test.go), [the Lean model](Calculator.lean), and [the checked proofs](Proofs.lean).

## Part 2 · What happens to the proof when the Go code changes?

One character turns division into multiplication. Follow the edit from Go into Goose’s generated code and see which of the two promises Perennial can still prove.

**[Read the four-page tutorial](part2/TUTORIAL.md)** · **[Open the illustrated PDF](part2/part-2.pdf)** · **[See the proof](part2/CalcProof.lean)**
