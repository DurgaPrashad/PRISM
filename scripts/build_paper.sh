#!/bin/sh
# Figures, tables and PDF of the paper from results/. Needs a TeX distribution.
set -e
cd "$(dirname "$0")/.."
python3 scripts/make_diagrams.py
python3 scripts/make_results.py > /dev/null
mkdir -p paper/figures
cp assets/figures/*.pdf assets/screenshots/dashboard.png paper/figures/
cd paper
pdflatex -interaction=nonstopmode PRISM_Research_Paper_Source.tex > build.log || true
pdflatex -interaction=nonstopmode PRISM_Research_Paper_Source.tex > build.log
mv PRISM_Research_Paper_Source.pdf PRISM_Research_Paper.pdf
cp PRISM_Research_Paper.pdf ../frontend/public/
