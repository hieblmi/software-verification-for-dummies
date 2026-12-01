import Calculator

namespace Calc

theorem divide_zero (a : Int) : divide a 0 = none := by
  simp [divide]

theorem divide_nonzero (a b : Int) (h : b ≠ 0) :
    divide a b = some (a.tdiv b) := by
  simp [divide, h]

theorem div_zero (a : Int) : eval .div a 0 = none :=
  divide_zero a

theorem div_nonzero (a b : Int) (h : b ≠ 0) :
    eval .div a b = some (a.tdiv b) :=
  divide_nonzero a b h

theorem div_fails_iff (a b : Int) :
    eval .div a b = none ↔ b = 0 := by
  by_cases h : b = 0
  · simp [eval, divide, h]
  · simp [eval, divide, h]

theorem add_ok (a b : Int) : eval .add a b = some (a + b) := by
  rfl

theorem sub_ok (a b : Int) : eval .sub a b = some (a - b) := by
  rfl

theorem mul_ok (a b : Int) : eval .mul a b = some (a * b) := by
  rfl

theorem unknown_fails (a b : Int) : eval .unknown a b = none := by
  rfl

end Calc
