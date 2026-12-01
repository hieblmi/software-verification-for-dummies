import Calculator

namespace Calc

theorem div_zero (a : Int) : eval .div a 0 = none := by
  simp [eval]

theorem div_nonzero (a b : Int) (h : b ≠ 0) :
    eval .div a b = some (a.tdiv b) := by
  simp [eval, h]

theorem div_fails_iff (a b : Int) :
    eval .div a b = none ↔ b = 0 := by
  by_cases h : b = 0
  · simp [eval, h]
  · simp [eval, h]

theorem add_ok (a b : Int) : eval .add a b = some (a + b) := by
  rfl

theorem sub_ok (a b : Int) : eval .sub a b = some (a - b) := by
  rfl

theorem mul_ok (a b : Int) : eval .mul a b = some (a * b) := by
  rfl

theorem unknown_fails (a b : Int) : eval .unknown a b = none := by
  rfl

end Calc
