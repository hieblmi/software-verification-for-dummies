# Software Verification for Dummies

*Reading a Lean proof through a Go calculator*

An AI assistant submits a four-operation calculator for review. Eight divided by two gives four. Seven divided by zero gives an error. The pull request includes a proof with a promising name, `div_zero`. Would you approve division on that evidence?

Here is the whole claim in plain English. “For every integer `a`, dividing `a` by zero returns an error.” A peculiar calculator satisfies it perfectly.

```text
                  7 ÷ 0         8 ÷ 2
Our calculator    error         4
A broken one      error         error
                  ^^^^^
             Both keep the promise.
```

The author has established something worth knowing. A caller can rely on the zero-divisor rule in the model. The same caller still needs a reason to believe that an ordinary division will succeed and return the right number.

That distinction runs through software verification. Someone states a property of a program. Someone gives an argument for it. A proof checker can check the argument. Deciding whether the property answers the caller’s question takes an engineer who understands the caller. That remains true when an AI assistant writes all three lines of a proof.

## Two ways to get zero

Here is the Go calculator from the review. The return type has two parts. The integer carries the answer, and the Boolean says whether the calculation succeeded.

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

Follow the division branch with `a = 1` and `b = 2`. The guard lets the calculation through. Integer division rounds one half toward zero, so the caller receives `(0, true)`. With `a = 1` and `b = 0`, the guard returns early with `(0, false)`. The number alone would leave the caller guessing.

The first line settles a different question. Although each input fits in 32 signed bits, 50,000 squared is 2,500,000,000. The calculator widens both operands before it multiplies, so there is room for the product.

## From a test case to a contract

The `want` column in a Go table test records a promise about one call. A **specification** states the behavior a caller can rely on across a whole set of calls. Here is the calculator’s contract. “Any operands” means any two values its `int32` parameters can hold.

| Request | Condition | Return value | OK? |
| --- | --- | --- | --- |
| Add | Any operands | Their sum | true |
| Subtract | Any operands | First minus second | true |
| Multiply | Any operands | Their product | true |
| Divide | Nonzero divisor | Quotient toward zero | true |
| Divide | Zero divisor | 0 | false |
| Unknown operation | Any operands | 0 | false |

Consider the two signed integers −7 and 2. Their exact quotient is −3.5. Both −3 and −4 might seem reasonable integer answers. The word “toward” in the table settles which one the caller gets. Go gives −3. [Go integer operators](https://go.dev/ref/spec#Integer_operators)

A test can compare that answer with −3. It takes only one disagreement to disprove the rule. A proof goes in the other direction. It begins with arbitrary inputs and gives a reason the rule holds for all of them. A condition such as “nonzero divisor” determines which calls the argument must cover.

## How to read the Lean function

Lean can express an executable model of the calculator. Its operation type, `Op`, has five values. Four stand for the arithmetic operations. The fifth, `unknown`, represents all strings that reach the Go switch’s default branch.

```lean
def eval (op : Op) (a b : Int) : Option Int :=
  match op with
  | .add => some (a + b)
  | .sub => some (a - b)
  | .mul => some (a * b)
  | .div => if b = 0 then none else some (a.tdiv b)
  | .unknown => none
```

Read the first line from left to right. `def eval` gives the function a name. `(op : Op)` says that `op` has type `Op`. The grouped parameters `(a b : Int)` are two integers. The final colon introduces the result type, `Option Int`. The symbol `:=` starts the definition. Each `|` below it introduces a case, and `=>` gives that case’s result.

The type `Option Int` preserves the distinction we saw in Go. A successful call produces `some` wrapped around the answer, even when that answer is zero. A failed call produces `none`.

```text
Call             Go result        Lean result
1 ÷ 2            (0, true)        some 0
1 ÷ 0            (0, false)       none
−7 ÷ 2           (−3, true)      some (−3)
```

Lean’s `Int` represents mathematical integers. For comparison with the Go function we restrict the inputs to its 32-bit range. The division branch uses `a.tdiv b` for division truncated toward zero.

## Why one proof covers every numerator

```lean
theorem div_zero (a : Int) : eval .div a 0 = none := by
  simp [eval]
```

The name `div_zero` is for the reader. The statement Lean checks begins with `(a : Int)`. Here `a` stands for an arbitrary integer. The expression `eval .div a 0` calls the calculator with operation, numerator, and divisor in that order. The equal sign makes a claim about the result.

The word `by` begins the proof. A **goal** is a statement the proof still owes. A **tactic** is an instruction that helps construct a proof of that goal. Here `simp [eval]` asks Lean to unfold `eval` and simplify with known equalities. Its work fits on three lines.

```text
eval .div a 0 = none
  (if 0 = 0 then none else some (a.tdiv 0)) = none
  none = none
```

The divisor settles the branch before the value of `a` matters. That is how one argument can cover every numerator. Lean’s kernel checks the proof constructed by the tactic.

Another common proof word is `rfl`, short for reflexivity. It works when the two sides reduce to the same expression. In the addition case, unfolding the function already does all the work.

```lean
theorem add_ok (a b : Int) : eval .add a b = some (a + b) := by
  rfl
```

## The missing half of division

Here is the broken calculator from the first page. All the other branches stay as written. Division gets this one line.

```lean
  | .div => none
```

The proof of `div_zero` becomes even shorter in spirit. Unfolding the function turns the goal into `none = none` immediately. The proof checker has every reason to accept it.

| Call | Intended answer | Broken model | Covered by div_zero? |
| --- | --- | --- | --- |
| 7 divided by 0 | none | none | Yes |
| 8 divided by 2 | some 4 | none | No |
| −7 divided by 2 | some (−3) | none | No |

Now the review question has a concrete answer. The call `8 ÷ 2` disproves the claim that the broken model implements our contract. It tells us nothing damaging about `div_zero`, whose divisor is fixed at zero. A theorem can be true and still leave a customer’s most ordinary request unanswered.

One tempting repair promises “some integer” whenever the divisor is nonzero. A calculator that returns 42 on every successful division could keep that promise, too. The missing detail is the relationship between the answer and the two operands.

## A name for an assumption

In the original model, the other path through the guard has its own theorem. It names both the condition that selects the path and the value the caller receives.

```lean
theorem div_nonzero (a b : Int) (h : b ≠ 0) :
    eval .div a b = some (a.tdiv b) := by
  simp [eval, h]
```

The first pair of parentheses introduces two integers. The next pair introduces evidence. Read `(h : b ≠ 0)` as “suppose `b` differs from zero, and call that fact `h`.” This requirement is the **precondition**. The equality after the colon is the **postcondition**, the promised outcome for inputs that meet the requirement.

The brackets in `simp [eval, h]` now carry two pieces of information. Unfolding `eval` exposes the question `b = 0`. The fact `h` settles it. Lean simplifies the result to `some (a.tdiv b)`, the same expression that appears on the right of the equality.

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

For `8 ÷ 2`, the precondition holds and the promised quotient is 4. The calculator that refuses every division returns `none` here. The calculator that always answers 42 returns `some 42`. Both fail the same theorem for the same call.

## What “exactly when” buys the caller

Suppose a caller sees `none` after requesting division. Can they infer that the divisor was zero? Our first theorem ran the other way, from a zero divisor to failure. Lean’s `↔` means “if and only if.” It puts both directions in one statement.

```lean
theorem div_fails_iff (a b : Int) :
    eval .div a b = none ↔ b = 0 := by
  by_cases h : b = 0
  · simp [eval, h]
  · simp [eval, h]
```

The tactic `by_cases` splits the proof into two goals. In the first, `h` stands for the fact that `b` is zero. In the second, `h` stands for the fact that `b` differs from zero. Each dot begins the proof for one case. The tactic under each dot is spelled the same because each case supplies its own `h`.

```text
Assumption     “result = none”     “b = 0”
b = 0               true             true
b ≠ 0               false            false
```

Why does the second row work? The successful result has the shape `some q`. It cannot equal `none` for any `q`. The expressions on either side of `↔` therefore agree in both rows.

It is worth keeping the quotient theorem alongside this one. An answer of `some 42` for every nonzero divisor would fill in this table exactly as shown. A caller who cares about the number inside `some` relies on `div_nonzero`.

## Which calculator has the proof?

Imagine a one-character typo in the Go division branch. The Lean definition still uses `tdiv`. For the same call, the two pieces of code now tell different stories.

```text
Go     return x * y, true    8 ÷ 2 gives (16, true)
Lean   some (a.tdiv b)       8 ÷ 2 gives some 4
```

The Go test expecting 4 fails. All the Lean theorems still hold. Each theorem mentions `eval`, the function we defined in Lean. Its definition and proofs have stayed exactly as they were. An engineer wrote the correspondence between Go and Lean by hand, and the typo broke that correspondence.

Another detail hides in multiplication. For two inputs of 50,000, `int64(a) * int64(b)` gives 2,500,000,000. With `int64(a * b)`, the product overflows in 32 bits first. The widened result is −1,794,967,296. Both Go expressions look plausible beside the model’s `a * b`. The order of conversion matters.

```text
This tutorial
  Go source   -- modeled by hand --> Lean calculator

With Goose and Perennial
  Go source   -- translated -----> Go program in Lean
```

Goose translates supported Go source into a language defined in Lean. Perennial provides rules for proving claims about that translation. Regenerating the translation after a Go edit brings the edit into the proof check. The resulting guarantee depends on the translation, the model of Go, and the stated assumptions. [Perennial proof tutorial](https://github.com/mit-pdos/perennial/blob/lean/docs/PERENNIAL_PROOF_TUTORIAL.md)

## Reading an AI-generated proof in review

A teammate posts an update. “The proof now covers every operation when the right operand is nonzero.” It sounds like a small qualification for division. Attached to the whole calculator, it changes who can rely on addition and multiplication as well.

```text
Proposed condition for every call: b ≠ 0

7 ÷ 0     promised an error     excluded
7 + 0     promised seven        excluded
7 × 0     promised zero         excluded
```

A useful review comment fits in two sentences. “Our API accepts `7 + 0`. Can we keep `b ≠ 0` on the successful division theorem and preserve the addition guarantee for zero?” A concrete caller makes it easy for the author to see what the new assumption would cost.

Three details are worth reading in any generated theorem. **The parameters and assumptions** tell you who qualifies. **The conclusion** tells you what those callers get. **The named function** tells you which code the proof covers. An AI assistant can help test your reading by suggesting a bad implementation that still satisfies the statement. The calculator that refuses every division is one such example.

What could the reviewer approve? Here is a claim the evidence supports.

*Lean checks the arithmetic and error rules of our integer calculator model for every modeled input. Go tests check selected calls to the Go implementation, including signed division and wide products.*
