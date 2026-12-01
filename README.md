# Software Verification for Dummies

*Reading a Lean proof through a Go calculator*

Two calculators pass a proof about division by zero. One of them refuses to divide anything at all. What did the proof establish?

**[Read the tutorial](TUTORIAL.md)** · **[Read the illustrated PDF](software-verification-for-dummies.pdf)**

This ten-page guide is for software engineers who know what a unit test looks like and are curious how to read a proof. Every example and its outcome appear on the page. A small Go calculator supplies the code under review. Its Lean model shows how to read a theorem, follow a case split, and spot an assumption that quietly excludes a caller.

The source behind the examples is available in [the Go calculator](calc.go), [its test cases](calc_test.go), [the Lean model](Calculator.lean), and [the checked proofs](Proofs.lean).
