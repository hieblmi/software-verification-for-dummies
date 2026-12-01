# Software Verification for Dummies

*Part 1 · How to read a proof in Lean*

An AI assistant writes a Go calculator. It can add, subtract, multiply, and divide. The first three operations return a number. Division has one extra decision to make. What should the calculator do when someone asks for `8 ÷ 0`?

Here’s the division branch. The second number is `y`. The flag at the end of each return tells the caller whether the calculation worked.

```go
case "/":
    if y == 0 {
        return 0, false
    }
    return x / y, true
```

With `8 ÷ 2`, the code reaches the last line and returns `(4, true)`. With `8 ÷ 0`, it takes the early return. The caller sees `false` and knows to ignore the zero beside it.

A test can check what happens to 8. In code review, we might want to say a little more. “Whatever the first number is, dividing by zero gives no answer.” The interesting part of that sentence is *whatever*. How could we check it?

## The same two calls in Lean

Lean lets us write a function and state facts about it in the same language. Here’s a small model of the Go division code. The word `def` names the function `divide`. Its two inputs, `a` and `b`, are integers.

```lean
def divide (a b : Int) : Option Int :=
  if b = 0 then none else some (a.tdiv b)
```

`Option Int` says the function can return an integer or no answer. Lean spells those outcomes `some` and `none`. The expression `a.tdiv b` calculates the integer quotient, rounding toward zero as Go does.

| Call | Go returns | Lean returns |
| --- | --- | --- |
| 8 ÷ 2 | (4, true) | some 4 |
| 8 ÷ 0 | (0, false) | none |

There’s a reason to keep the word `some`. Zero can be a perfectly good answer. `0 ÷ 2` gives `some 0`. A caller can tell that apart from `none`.

## Why the first number can be anything

Here’s our first proof. The first line states the rule. The second tells Lean how to check it.

```lean
theorem divide_zero (a : Int) : divide a 0 = none := by
  simp [divide]
```

Read `(a : Int)` as “pick any integer and call it `a`.” Read `divide a 0 = none` as “dividing that integer by zero gives no answer.” The word `by` marks where the proof starts.

`simp [divide]` asks Lean to look inside `divide` and simplify. Follow the decision it finds there.

```text
Call          divide a 0
Question      Is the second number zero?
Decision      Yes. Return none.
```

Where did we use the value of `a`? Nowhere. The zero in the second slot settled the question. That’s why the same proof works for 8, for 19, and for every other integer. Lean can check this reasoning without trying each number.

## A broken calculator passes

Suppose the assistant accidentally writes a version of `divide` that returns `none` for every call. Here’s what happens to the two calls we started with.

| Call | Expected | Broken calculator |
| --- | --- | --- |
| 8 ÷ 0 | none | none |
| 8 ÷ 2 | some 4 | none |

Would Lean still accept our first proof? **Yes.** Look at the zero in `divide a 0`. The theorem covers only the first row. The broken calculator gives exactly the answer we asked for in that row.

This is why the statement of a theorem deserves its own code review. If the assistant’s summary says “division is verified,” a useful reply is “What does our proof say about `8 ÷ 2`?” We know the answer ought to be 4. We haven’t asked Lean to establish that yet.

## What happens when division works?

The second rule covers calls like `8 ÷ 2`. If the second number is anything except zero, the calculator must return the integer quotient. Here’s where that condition appears in Lean.

```lean
theorem divide_nonzero (a b : Int) (h : b ≠ 0) :
    divide a b = some (a.tdiv b) := by
  simp [divide, h]
```

The new piece is `(h : b ≠ 0)`. It means “we know `b` differs from zero, and we’ll call that fact `h`.” As before, `simp` looks inside `divide`. This time it uses `h` to skip the early return. What’s left is `some (a.tdiv b)`, exactly the answer the rule promises.

```text
                    Is b zero?
                   /          \
                 yes           no
                  |             |
                none       some (a.tdiv b)
                8 ÷ 0      8 ÷ 2 gives some 4
```

Now the broken calculator has a problem. The number 2 meets the condition, so the second rule promises `some 4` for `8 ÷ 2`. A function that returns `none` every time can’t satisfy that rule.

## Which code did we check?

Imagine a typo in Go. The last line of the division branch now multiplies. Here’s what the same caller would see.

```text
Input     8 ÷ 2
Go        x * y       returns 16
Lean      a.tdiv b    returns 4
```

The Go test that expects 4 fails. Both Lean proofs still pass. The explanation is in the name `divide`. It refers to the function we wrote in Lean. Changing a line in Go leaves that function exactly as it was.

In a project that needs proofs tied to its Go source, Goose can translate supported Go code into a form Lean can read. Perennial provides the tools to prove things about that translation. Our example uses a hand-written model, so the link to Go still depends on the two functions agreeing. [Perennial proof tutorial](https://github.com/mit-pdos/perennial/blob/lean/docs/PERENNIAL_PROOF_TUTORIAL.md)

For this review, we can give a precise answer. The Lean model returns no answer for division by zero and the integer quotient for every other divisor. The Go tests check particular calls to the code we ship. When an assistant says “the proof passes,” two questions get us back to that level of detail. **What does the proof guarantee? Which function does it cover?**
