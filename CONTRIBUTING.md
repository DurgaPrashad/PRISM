# Contributing

1. Open an issue that describes the problem or idea.
2. Create a branch, keep changes small, add a test.
3. Run `python -m pytest`, `cd frontend && npm test && npm run build`.
4. `prism/engine.py` and `frontend/lib/engine.ts` must stay equivalent. Regenerate the fixture with `python scripts/make_parity_fixture.py`.
5. Never commit videos, datasets, credentials or invented results. Every number in the paper comes from `results/`.
