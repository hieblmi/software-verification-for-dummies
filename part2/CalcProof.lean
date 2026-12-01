module

public import CalcProof.GeneratedProof.github_com.hieblmi.software_verification_for_dummies

@[expose] public section
noncomputable section

namespace Perennial.github_com.hieblmi.software_verification_for_dummies

open Iris Iris.BI Iris.ProgramLogic Iris.Std OFE Iris.ProofMode

variable [GooseExts] [GooseSemantics] [GooseInterp] [GoGlobalContext]
variable {hlc : HasLC} {GF : BundledGFunctors} [HeapGS hlc GF]
variable [go.Semantics] [Assumptions]

/-- The literal call to the package's translated Eval function with op = "/". -/
abbrev evalDiv (a b : w32) : Expr :=
  App (App (App (Val (@! Eval)) (Val #(go!"/"))) (Val #a)) (Val #b)

theorem eval_div_zero (a : w32) :
    {{ (True : IProp GF) }} (evalDiv (GF := GF) a (W32 0))
    {{ RET (PairV #(W64 0) #false); True }} := by
  unfold evalDiv
  wp_start
  wp_auto
  wp_end

theorem eval_div_nonzero (a b : w32) (hb : b ≠ W32 0) :
    {{ (True : IProp GF) }} (evalDiv (GF := GF) a b)
    {{ RET (PairV #((W64 (sint.Z a)).sdiv (W64 (sint.Z b))) #true); True }} := by
  have hwide : W64 (sint.Z b) ≠ W64 0 := by
    intro h
    apply hb
    word
  have hden : sint.Z (W64 (sint.Z b)) ≠ 0 := by
    intro h
    apply hwide
    word
  unfold evalDiv
  wp_start
  wp_auto
  -- Eval's explicit zero guard.
  simp only [hwide, decide_false]
  wp_auto
  -- Go division itself checks for a zero divisor before computing the quotient.
  try (simp only [hden, ↓reduceIte]; wp_auto)
  wp_end

end Perennial.github_com.hieblmi.software_verification_for_dummies
