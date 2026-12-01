#!/bin/sh
# Regenerate the Lean input from the current calc.go before checking the claims.
set -eu
cd "$(dirname "$0")"
part2_dir=$(pwd)
lake env true
export GOTOOLCHAIN=go1.26.11
tools_dir="$part2_dir/.lake/goose-bin"
mkdir -p "$tools_dir"
go build -C .lake/packages/perennial -o "$tools_dir/" ./goose/cmd/goose ./goose/cmd/proofgen
package=github.com/hieblmi/software-verification-for-dummies
"$tools_dir/goose" -lean-root "$package=CalcProof" -out CalcProof/Code -dir .. .
"$tools_dir/proofgen" -lean-root "$package=CalcProof" -out CalcProof/GeneratedProof \
    -configdir CalcProof/Code -dir .. .
lake build
