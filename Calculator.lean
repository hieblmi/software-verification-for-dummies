namespace Calc

inductive Op where
  | add | sub | mul | div | unknown
  deriving Repr, DecidableEq

def eval (op : Op) (a b : Int) : Option Int :=
  match op with
  | .add => some (a + b)
  | .sub => some (a - b)
  | .mul => some (a * b)
  | .div => if b = 0 then none else some (a.tdiv b)
  | .unknown => none

end Calc
