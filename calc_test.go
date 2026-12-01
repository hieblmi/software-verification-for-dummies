package calc

import "testing"

func TestEval(t *testing.T) {
	tests := []struct {
		name, op string
		a, b     int32
		want     int64
		ok       bool
	}{
		{"add zero", "+", 7, 0, 7, true},
		{"subtract", "-", 3, 5, -2, true},
		{"wide product", "*", 50_000, 50_000, 2_500_000_000, true},
		{"divide", "/", 8, 2, 4, true},
		{"round toward zero", "/", -7, 2, -3, true},
		{"zero quotient", "/", 1, 2, 0, true},
		{"zero divisor", "/", 7, 0, 0, false},
		{"wide quotient", "/", -1 << 31, -1, 1 << 31, true},
		{"unknown operation", "?", 7, 2, 0, false},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, ok := Eval(tc.op, tc.a, tc.b)
			if got != tc.want || ok != tc.ok {
				t.Fatalf("Eval(%q, %d, %d) = (%d, %t), want (%d, %t)",
					tc.op, tc.a, tc.b, got, ok, tc.want, tc.ok)
			}
		})
	}
}
