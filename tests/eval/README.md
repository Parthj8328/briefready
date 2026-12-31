# BriefReady Evaluation Set

This folder holds 15 varied, vague client messages with hand-labelled expected statuses across all 11 scoping categories (`165` total labels) for team review and automated evaluation.

## Files

- `messages.json` — 15 client messages (`eval-01` through `eval-15`), expected statuses (`confirmed` / `unclear` / `missing`), and review notes. Includes the main spec sample (`eval-01`), curly-quote normalisation (`eval-14`), and a prompt-injection attempt (`eval-15`).
- `run_eval.py` — Calls the real backend pipeline (`analyze_with_gemini` → `verify_items` → `build_brief`) and prints:
  - Classification accuracy (target: `>= 90%`)
  - Exact quote accuracy (target: `100%`)
  - Missing items wrongly marked confirmed (target: `0`)
  - Successful brief generation rate (target: `>= 95%`)
  - Full mismatch/error breakdown

## Label review rule

Review `messages.json` as a team before relying on scores. **Never edit expected labels solely to raise a score.** Report the real numbers even when below target.

## How to run

1. Validate dataset structure (no API key required):
   ```bash
   backend/.venv/bin/python tests/eval/run_eval.py --check-labels
   ```

2. Run the live Gemini evaluation (requires `GEMINI_API_KEY` in `.env` or environment):
   ```bash
   backend/.venv/bin/python tests/eval/run_eval.py
   ```
   Optional flags: `--limit N`, `--delay SECONDS`, `--output path/to/report.json`.
