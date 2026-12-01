# Software Verification for Dummies

*A Go calculator and your first proofs in Lean*

You ask an AI assistant for a calculator. It writes a switch, four arithmetic operations, and a guard against division by zero. You try eight divided by two. Four. Seven divided by zero. Error. You could ship a surprising number of bugs past those two tests. Which promise would you like to make to the next person who calls this function?

This book is for someone who has written a unit test and has yet to write a proof. You'll run the Go calculator, describe its behavior in Lean, and prove something about division. Then you'll break the calculator twice. Only one of those edits will break the finished proof. By the end you can explain which one, and why.

### At your keyboard

Install Go 1.22 or later and Lean through its toolchain manager, Elan. The Lean extension for VS Code gives you a window into a proof as you write it. The repository pins Lean 4.19.0 and uses its standard library. [Go installation](https://go.dev/doc/install) · [Lean installation](https://lean-lang.org/install/)

```sh
git clone https://github.com/hieblmi/software-verification-for-dummies.git
cd software-verification-for-dummies
go test ./...
lake build
```

Run the commands from your clone. The first build can take a moment while Elan fetches the pinned version. A passing Go test and a successful Lean build are your starting point. Open `Practice.lean` in the editor and keep it nearby.

## The calculator in the review

Here is the generated function in `calc.go`. Trace the call `Eval("/", 1, 2)` with your finger. Now trace `Eval("/", 1, 0)`. Both callers get the number zero back. Which caller can use it?

```go
func Eval(op string, a, b int32) (int64, bool) {
    x, y := int64(a), int64(b)
    switch op {
    case "+":
        return x + y, true
    case "-":
        return x - y, true
    case "*":
        return x * y, true
    case "/":
        if y == 0 {
            return 0, false
        }
        return x / y, true
    default:
        return 0, false
    }
}
```

The flag settles it. One half rounds to zero in integer arithmetic, so the first call succeeds. The second returns `false`. A caller that discards the flag loses a distinction the calculator went to some trouble to preserve.

The first line matters, too. Each operand fits in 32 signed bits. Two such numbers can produce a product that takes more room. Converting both operands to `int64` before multiplying makes room even for the product of the two smallest `int32` values. Try `go test -v -run TestEval/wide_product` to see the case that checks 50,000 squared.

## What does the caller get?

A **specification** states the behavior a caller can rely on. You already write the beginnings of one when you fill in the `want` column of a table test. To turn those examples into a contract, replace the particular inputs with names and say which values those names can take.

| Request | Condition | Return value | OK? |
| --- | --- | --- | --- |
| Add | Any operands | Their sum | true |
| Subtract | Any operands | First minus second | true |
| Multiply | Any operands | Their product | true |
| Divide | Nonzero divisor | Quotient toward zero | true |
| Divide | Zero divisor | 0 | false |
| Unknown operation | Any operands | 0 | false |

Read “any” as “any pair of signed 32-bit inputs accepted by the Go function.” The quotient rule settles an easy disagreement. Go returns −3 for −7 divided by 2. A calculator that rounds down would return −4. Both conventions have their uses. Our caller gets the first one. [Go integer operators](https://go.dev/ref/spec#Integer_operators)

### From an example to a property

```text
One test       7 divided by 0    gives an error
One claim      a divided by 0    gives an error
               ^
               every allowed numerator
```

A table test checks the rows you supply. A fuzzer can supply many more. One counterexample settles that a claim is false. To establish the claim for every numerator, we'll give Lean an argument that works with the name `a` still standing in for any value.

## Give the calculation a name in Lean

Open `Calculator.lean`. Its `Op` type has five possible values. Four name arithmetic operations. The fifth, `unknown`, stands for every string the Go switch sends to its default branch. Here is the rest of the model.

```lean
def eval (op : Op) (a b : Int) : Option Int :=
  match op with
  | .add => some (a + b)
  | .sub => some (a - b)
  | .mul => some (a * b)
  | .div => if b = 0 then none else some (a.tdiv b)
  | .unknown => none
```

`some 0` means that zero is an answer. `none` means that the caller gets no answer. Those are two different values of the type `Option Int`. In the Go interface they correspond to `(0, true)` and `(0, false)`. The model omits the numeric placeholder on failure.

Lean's `Int` has room for arbitrarily large integers. It lets us write the arithmetic contract directly. For a comparison with Go, choose operands in the `int32` range. The Go function widens them before it calculates. In the division branch we chose `Int.tdiv` so that a negative quotient rounds toward zero, as Go requires.

### Try it

In `Practice.lean`, find `#eval eval .div (-7) 2`. The first `#eval` asks Lean to run an expression. The second `eval` names our calculator. Change the divisor from 2 to 0 and read the output. You can also run the file from the terminal.

```sh
lake env lean Practice.lean
```

## Write a proof while the numerator is still unknown

Add this declaration to `Practice.lean`. In VS Code, put the cursor just after `by` and read the goal in Lean's Infoview. Then move to the end of the last line.

```lean
theorem zero_practice (a : Int) :
    eval .div a 0 = none := by
  simp [eval]
```

A **theorem** names a statement and supplies a proof. Read this one aloud. “Pick any integer `a`. Evaluating division with numerator `a` and divisor zero returns `none`.” The colon after the parameter introduces the claim. The words after `by` give instructions for building a proof that Lean's kernel can check.

Here is what `simp [eval]` does in this case. `simp` simplifies an expression using known equalities. The brackets tell it to unfold our definition of `eval`.

```text
eval .div a 0 = none
       |  choose the division branch
       v
(if 0 = 0 then none else some (a.tdiv 0)) = none
       |  the condition is true
       v
none = none
```

The last line holds because both sides are identical. Notice which number we had to inspect. The divisor picked the branch. The numerator sat on the page, untouched. The same reasoning therefore works for every numerator.

**Try a neighboring claim.** Prove `eval .unknown a b = none` for arbitrary integers `a` and `b`. Use the same proof instruction. Run `lake env lean Practice.lean` to check your work. The worked answers live in `Proofs.lean`.

## A calculator that refuses every division

Imagine a reviewer approving the division feature on the strength of the theorem you just proved. Before you read on, invent a calculator that passes that theorem and would draw a complaint from its first customer.

Try this edit in `Calculator.lean`. Replace the whole division branch with one line.

```lean
  | .div => none
```

```sh
lake build Calculator
lake env lean Practice.lean
```

Your zero-divisor theorem still checks. The output of `#eval eval .div (-7) 2` now reads `none` if you kept the original example. The customer wanted −3. Try `lake build` as well. The repository includes the finished proofs, and the proof for a nonzero divisor now fails.

| Call | Intended answer | Edited model | Covered by the first theorem? |
| --- | --- | --- | --- |
| 7 divided by 0 | none | none | Yes |
| 8 divided by 2 | some 4 | none | No |
| −7 divided by 2 | some (−3) | none | No |

The first theorem says exactly what you asked. The missing promise concerns the other branch. Someone reading “handles division by zero” in a pull request might reasonably think the division feature was ready. The table gives that reviewer a precise follow-up question. What do callers get when division succeeds?

Restore the original `.div` line from the model on the previous pages and run `lake build` before continuing.

## Promise the quotient

Write a second theorem in `Practice.lean`. This time the caller supplies a fact about the divisor. Such a requirement on the inputs is a **precondition**. The guaranteed result is a **postcondition**.

```lean
theorem quotient_practice (a b : Int) (h : b ≠ 0) :
    eval .div a b = some (a.tdiv b) := by
  simp [eval, h]
```

Read `h : b ≠ 0` as “call the fact that `b` differs from zero `h`.” Imagine unfolding `eval` by hand. You reach an `if` whose condition is `b = 0`. The fact `h` rules out that branch. The remaining expression is precisely the promised quotient. You can see the effect yourself. Remove `, h` from the brackets, inspect the unfinished goal, then put it back.

The two theorems fit together like the two exits from the Go guard.

```text
                       divide a by b
                             |
                        is b zero?
                       /          \
                    yes            no
                     |              |
                    none       some (a.tdiv b)
                     |              |
                 div_zero       div_nonzero
```

**Review exercise.** Suppose an AI offers to replace `some (a.tdiv b)` with “there exists an integer `q` such that the result is `some q`.” Could the calculator now return 42 on every successful division? Write your verdict before moving on.

Yes. The number 42 supplies such a `q` even for 8 divided by 2. Spelling out the quotient gives a caller reason to trust the value inside `some`.

## Let the proof follow the branch

Can you say in one sentence *when* division fails? Try “division returns no answer exactly when the divisor is zero.” The word *exactly* gives you two promises. A zero divisor causes failure. Observing failure also tells the caller the divisor was zero.

```lean
theorem failure_practice (a b : Int) :
    eval .div a b = none ↔ b = 0 := by
  by_cases h : b = 0
  · simp [eval, h]
  · simp [eval, h]
```

`↔` means “if and only if.” The instruction `by_cases` opens two goals. In the first, Lean adds the assumption `h : b = 0`. In the second, `h` names the opposite assumption. Each dot begins the work for one goal. Step through them in the editor. In the second branch, a successful result has the shape `some q`. It can never equal `none`, whatever value `q` has.

**At the keyboard.** Enter the statement and the `by_cases` line first. Read both goals before filling in the dots. You can type `\ne` and a space for `≠`, `\iff` and a space for `↔`, and `\cdot` and a space for `·` in the Lean editor.

Here's a way to read the two goals while the editor is open.

```text
First goal    Assume b = 0.  Both sides are true.
Second goal   Assume b ≠ 0.  Both sides are false.
```

**At review.** Would this new theorem catch a calculator that always returned `some 42` on nonzero divisors? It would still pass. The theorem classifies failures. The previous page's theorem specifies answers. The finished file keeps both so that a reader can use either fact by name.

## Change the Go and leave the proof alone

Open `calc.go` and change the successful division line from `return x / y, true` to `return x * y, true`. Leave the Lean files alone. Predict the outcome of each command before you run it.

```sh
go test -run TestEval/divide -v
lake build
```

The Go test reports that the call with 8 and 2 returned 16 where it expected 4. The Lean build succeeds. Trace the files each command reads to see why.

```text
calc.go          --> Go test     --> compare 16 with 4
                                          fails

Calculator.lean  --> Lean kernel --> check theorems in
                                     Proofs.lean
                                          passes
```

The definition in `Calculator.lean` still uses `tdiv`. Its theorems remain true even while the Go calculator gives the wrong answer. You wrote the connection between those two files by hand. A successful proof about one does not establish that the other agrees with it.

Restore the Go division line and run `go test ./...`. For a second experiment, change `return x * y, true` in the multiplication branch to `return int64(a * b), true`. Run the wide-product test from the opening pages. Here the conversion comes too late. The 32-bit multiplication has already overflowed. Restore the original multiplication line when you're done.

## Review a proof from an AI assistant

A pull request changes the spec. The author says, “The new proof covers every operation when the right operand is nonzero.” The build passes. You have the contract from earlier and three minutes before lunch. Which call would you try first?

```text
Proposed precondition on every operation: b ≠ 0

Eval("/", 7, 0)      promised error       outside the claim
Eval("+", 7, 0)      promised seven       outside the claim
Eval("*", 7, 0)      promised zero        outside the claim
```

`7 + 0` makes a good review comment. It shows a caller losing a guarantee on an everyday input. Ask the author to keep the precondition local to the successful division case. You can even give an assistant a productive job here. Ask, “Find a bad implementation that satisfies my proposed theorem. Give me the shortest call that exposes it.” Check the suggested example yourself.

Three questions help when you review the next proof. **What does the caller get?** Read the conclusion, including error cases. **Who qualifies?** Try to name a valid caller excluded by a new assumption. **Which code did Lean check?** Follow the references from the theorem to the definition it mentions.

Lean accepts `sorry` as an unfinished proof and normally prints a warning. A reviewer who sees it still has work to do. To try the stricter check below, replace a proof in `Practice.lean` with `by sorry`. Run the command, inspect the diagnostic, and restore the proof.

```sh
lake env lean -DwarningAsError=true Practice.lean
```

## When the claim needs to follow the source

Suppose tomorrow's change lands in the Go calculator. You want that change to reach the proof checker. Goose translates supported Go source into a language defined in Lean. Perennial supplies rules for reasoning about those translated programs. In that workflow, rebuilding the translation brings a change in the Go function into the next proof check. [Perennial proof tutorial](https://github.com/mit-pdos/perennial/blob/lean/docs/PERENNIAL_PROOF_TUTORIAL.md)

```text
This project
  Go source     -- modeled by hand --> Lean calculator
                                       proof about eval

A Perennial project
  Go source     -- Goose translates --> translated program
                                        proof about that program
```

The second claim relies on the translation and Perennial's account of Go behavior. A reviewer can inspect both, along with the specification. Our hand-written model kept the first exercise small enough to see every branch on one screen.

### One last exercise

A teammate writes, “The calculator is verified.” Give them a sentence precise enough to put in the README. Try yours before reading mine.

*Lean checks the arithmetic and error rules of our integer calculator model for every modeled input. Go tests check selected calls to the Go implementation, including signed division and wide products.*

Try the same move on a test from your own code. Replace one carefully chosen input with a name. How much of the argument still goes through? [Theorem Proving in Lean 4](https://lean-lang.org/theorem_proving_in_lean4/)
