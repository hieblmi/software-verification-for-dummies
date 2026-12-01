# Software Verification for Dummies

*Part 2 · What happens to the proof when the Go code changes?*

At the end of Part 1, our calculator had a curious bug. Someone changed one character in the Go division branch.

```diff
- return x / y, true
+ return x * y, true
```

The call `8 ÷ 2` now returns 16. The Go test catches it. The Lean proof still passes. How can both tools be right?

The test calls `Eval` in Go. The proof checks a function called `divide` that we wrote by hand in Lean. That function still divides. The typo changed the code our users run, and nothing carried the change over to the proof.

We’ll keep the same calculator, the same two calls, and the same two promises. This time we’ll get the function for the proof directly from the Go source.

## Where the division sign goes

**Goose** is a translator. We gave it the Go package containing `Eval`. It produced a Lean file describing the whole function, including the switch, the early return, and the arithmetic. Here’s the small piece that matters to our typo.

```text
In Go                  In the generated file
x / y                  GoOp GoDiv go.int64
x * y                  GoOp GoMul go.int64
```

Those fragments come from two translations. We ran Goose on the original code, changed the slash to a star, and ran it again. In the generated function, one instruction changed. `GoDiv` became `GoMul`. The `go.int64` stayed the same because both versions use the same integer type.

Goose will happily translate either version. Both are legal Go. We still have to say which result the caller is entitled to.

## Two promises about Eval

**Perennial** supplies rules for reasoning about translated Go code. One rule tells us what a signed division instruction does. Others let us follow an `if`, read a local variable, or return two values. With those rules, Lean can check a proof about the function Goose produced.

```text
calc.go  ── Goose ──► translated Eval
                            │
                   Perennial’s Go rules
                            │
                       Lean checks
                        our proof
```

The first promise is short. For any first number, `Eval("/", a, 0)` returns `(0, false)`. The proof follows the division branch to `if y == 0`. That check succeeds, so the function returns early. It never reaches the arithmetic instruction.

Here’s the return value as it appears in the proof. `PairV` groups the two values. `W64` gives the zero the same width as the Go result.

```lean
PairV #(W64 0) #false
```

The second promise covers every nonzero divisor. `Eval` widens its two signed 32-bit inputs to 64 bits, divides them, and returns the integer quotient with `true`. For `8 ÷ 2` that gives `(4, true)`. The proof follows the other path through the same guard. This time the arithmetic instruction determines the answer.

## One typo, two proof results

We checked both promises, made the one-character edit in Go, regenerated the translation, and checked the same promises again.

| Promise | Original Go | After the typo |
| --- | --- | --- |
| Division by zero returns (0, false). | Proof passes | Proof passes |
| Division by a nonzero number returns the quotient and true. | Proof passes | Proof fails |

The early return explains the first row. Even a calculator that multiplies on the last line handles `8 ÷ 0` correctly. For the second row, Lean reaches a product where the promise requires a quotient. We also checked the edited function’s answer for `8 ÷ 2` in Lean. It returns `(16, true)`. The Go test reports the same 16. The caller was promised 4.

There’s one practical detail worth remembering. Lean reads the generated file. If we keep yesterday’s translation, we can still get yesterday’s green proof. The project’s check regenerates that file from the current Go source before it runs Lean.

So what can we say in review? We checked the two division promises against the translation of this revision of `Eval`. That claim relies on Goose translating the code faithfully and on Perennial’s rules describing Go correctly. The Go compiler and the machine running the binary sit outside this proof. [Proof and generated source](https://github.com/hieblmi/software-verification-for-dummies/tree/main/part2) · [Perennial’s proof guide](https://github.com/mit-pdos/perennial/blob/c8f01164b6c8ce716c83c088170a53f1923078b3/docs/PERENNIAL_PROOF_TUTORIAL.md)
