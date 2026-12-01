# Part 2 · What happens to the proof when the Go code changes?

**[Read the tutorial](TUTORIAL.md)** · **[Open the four-page PDF](part-2.pdf)**

The [two theorems](CalcProof.lean) check the division branch of [Eval](../calc.go). Both cover the full range of signed 32-bit inputs. The success theorem assumes a nonzero divisor and specifies signed 64-bit division after widening both inputs.

Goose generates [the body of Eval](CalcProof/Code/github_com/hieblmi/software_verification_for_dummies.lean). The generated package assumption ties the Go function name to that body. Perennial supplies the Go semantics and Lean checks the proofs under those assumptions.

### Reproducing the check

For maintainers with Go and Elan available, run `./part2/check.sh` from the repository root. The script uses the pinned Perennial checkout, regenerates the translation from the current Go source, and builds the proofs. Part 2 has its own Lean toolchain and Lake project.

To repeat the experiment in a scratch copy, change only `return x / y, true` in `calc.go` to `return x * y, true` and rerun the same script. The generated division instruction becomes multiplication. The zero-divisor theorem still checks and the nonzero-divisor theorem fails. The Go test for eight divided by two also reports the new value of sixteen.
