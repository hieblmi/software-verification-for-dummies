// Package calc implements a four-operation integer calculator.
package calc

// Eval returns the value and whether the operation succeeded.
// A zero divisor or an unknown operation returns (0, false).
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
