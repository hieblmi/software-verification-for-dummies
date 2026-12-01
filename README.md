# Software Verification for Dummies

*A Go calculator and your first proofs in Lean*

What does a passing proof buy you in code review? Start with a generated Go calculator, prove its division rules in a small Lean model, then introduce two bugs. One slips past a weak theorem. The other reveals which program the theorem covers.

**[Read the tutorial](TUTORIAL.md)** · **[Open the illustrated PDF](software-verification-for-dummies.pdf)**

You'll need Go 1.22 or later and [Lean with Elan](https://lean-lang.org/install/). Open [Practice.lean](Practice.lean) in a Lean-enabled editor to see each goal as you work. From the repository root, run

```sh
go test ./...
lake build
lake env lean Practice.lean
```

| File | What you'll find |
| --- | --- |
| [calc.go](calc.go) and [calc_test.go](calc_test.go) | Four operations, a success flag, and nine example calls |
| [Calculator.lean](Calculator.lean) | The hand-written integer model |
| [Practice.lean](Practice.lean) | A place to try the exercises |
| [Proofs.lean](Proofs.lean) | Checked solutions for all four operations and both error cases |

Lean checks the theorems about the model. The Go tests exercise the implementation. The last chapter explains how Goose and Perennial connect proofs to translated Go source.
