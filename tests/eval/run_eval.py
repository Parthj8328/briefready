"""Evaluation script for BriefReady's 15-message scoping benchmark.

Usage:
  # Validate dataset structure without calling Gemini:
  backend/.venv/bin/python tests/eval/run_eval.py --check-labels

  # Run live evaluation against Gemini (requires GEMINI_API_KEY in .env or shell):
  backend/.venv/bin/python tests/eval/run_eval.py
"""

import argparse
import json
import sys
import time
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
DATASET_PATH = Path(__file__).resolve().parent / "messages.json"

sys.path.insert(0, str(BACKEND_DIR))

from app.brief import DELIVERABLE_CATEGORIES, TO_BE_CONFIRMED, build_brief  # noqa: E402
from app.config import get_gemini_api_key, get_gemini_model  # noqa: E402
from app.gemini import AnalysisError, analyze_with_gemini  # noqa: E402
from app.models import SCOPING_CATEGORIES  # noqa: E402
from app.verify import quote_exists_in_message, verify_items  # noqa: E402

VALID_STATUSES = {"confirmed", "unclear", "missing"}


def load_dataset(path: Path) -> list[dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list) or len(data) == 0:
        raise ValueError("Evaluation dataset must be a non-empty JSON list.")
    return data


def validate_dataset(cases: list[dict]) -> None:
    expected_categories = set(SCOPING_CATEGORIES)
    seen_ids: set[str] = set()

    for idx, case in enumerate(cases, start=1):
        case_id = case.get("id", f"<row {idx}>")
        if case_id in seen_ids:
            raise ValueError(f"Duplicate case id: {case_id}")
        seen_ids.add(case_id)

        message = case.get("message", "")
        if not isinstance(message, str) or not message.strip():
            raise ValueError(f"{case_id}: message must be non-empty text.")

        expected = case.get("expected_statuses")
        if not isinstance(expected, dict):
            raise ValueError(f"{case_id}: expected_statuses must be a dict.")

        actual_categories = set(expected.keys())
        if actual_categories != expected_categories:
            missing = expected_categories - actual_categories
            extra = actual_categories - expected_categories
            raise ValueError(
                f"{case_id}: category mismatch (missing={sorted(missing)}, extra={sorted(extra)})"
            )

        for category, status in expected.items():
            if status not in VALID_STATUSES:
                raise ValueError(
                    f"{case_id}: invalid status '{status}' for category '{category}'."
                )


def _brief_is_valid(verified_items: list, brief) -> bool:
    if len(brief.sections) != len(SCOPING_CATEGORIES):
        return False
    if len(brief.deliverables) != len(DELIVERABLE_CATEGORIES):
        return False

    by_category = {item.category: item for item in verified_items}
    for section in brief.sections:
        item = by_category.get(section.category)
        if item is None:
            return False
        if item.status != "confirmed" or item.needs_review:
            if section.confirmed or section.value != TO_BE_CONFIRMED:
                return False
        elif not section.confirmed or not section.value.strip():
            return False

    return True


def score_results(cases: list[dict], run_outputs: list[dict]) -> dict:
    total_labels = 0
    correct_labels = 0
    total_quotes_checked = 0
    exact_quotes = 0
    missing_marked_confirmed = 0
    successful_briefs = 0
    api_failures = 0
    mismatches: list[dict] = []

    for case, result in zip(cases, run_outputs):
        if result.get("error"):
            api_failures += 1
            mismatches.append(
                {
                    "id": case["id"],
                    "title": case["title"],
                    "error": result["error"],
                }
            )
            continue

        verified_items = result["items"]
        brief = result["brief"]
        if _brief_is_valid(verified_items, brief):
            successful_briefs += 1

        by_category = {item.category: item for item in verified_items}
        for category in SCOPING_CATEGORIES:
            expected_status = case["expected_statuses"][category]
            item = by_category[category]
            total_labels += 1

            if item.status == expected_status:
                correct_labels += 1
            else:
                mismatches.append(
                    {
                        "id": case["id"],
                        "category": category,
                        "expected": expected_status,
                        "predicted": item.status,
                        "quote": item.quote,
                        "needs_review": item.needs_review,
                    }
                )

            if expected_status == "missing" and item.status == "confirmed":
                missing_marked_confirmed += 1

            if item.status in ("confirmed", "unclear"):
                total_quotes_checked += 1
                if quote_exists_in_message(item.quote, case["message"]):
                    exact_quotes += 1

    total_cases = len(cases)
    classification_acc = (correct_labels / total_labels * 100) if total_labels else 0.0
    exact_quote_acc = (
        (exact_quotes / total_quotes_checked * 100) if total_quotes_checked else 100.0
    )
    brief_success_rate = (successful_briefs / total_cases * 100) if total_cases else 0.0

    return {
        "total_cases": total_cases,
        "api_failures": api_failures,
        "total_labels": total_labels,
        "correct_labels": correct_labels,
        "classification_accuracy_pct": round(classification_acc, 2),
        "total_quotes_checked": total_quotes_checked,
        "exact_quotes": exact_quotes,
        "exact_quote_accuracy_pct": round(exact_quote_acc, 2),
        "missing_marked_confirmed": missing_marked_confirmed,
        "successful_briefs": successful_briefs,
        "brief_success_rate_pct": round(brief_success_rate, 2),
        "mismatches": mismatches,
    }


def print_report(summary: dict, model: str) -> None:
    print("\nBriefReady Evaluation Report")
    print("=" * 40)
    print(f"Model: {model}")
    print(f"Cases evaluated: {summary['total_cases']} (API failures: {summary['api_failures']})")
    print(
        f"Classification accuracy:           {summary['classification_accuracy_pct']:.2f}% "
        f"({summary['correct_labels']}/{summary['total_labels']})  [target: >= 90%]"
    )
    print(
        f"Exact quote accuracy:              {summary['exact_quote_accuracy_pct']:.2f}% "
        f"({summary['exact_quotes']}/{summary['total_quotes_checked']})  [target: 100%]"
    )
    print(
        f"Missing wrongly marked confirmed:  {summary['missing_marked_confirmed']}  [target: 0]"
    )
    print(
        f"Successful brief generation:       {summary['brief_success_rate_pct']:.2f}% "
        f"({summary['successful_briefs']}/{summary['total_cases']})  [target: >= 95%]"
    )

    mismatches = summary["mismatches"]
    if mismatches:
        print(f"\nMismatches / Errors ({len(mismatches)}):")
        for entry in mismatches:
            if "error" in entry:
                print(f"  - [{entry['id']}] ERROR: {entry['error']}")
            else:
                review_flag = " [needs_review]" if entry.get("needs_review") else ""
                print(
                    f"  - [{entry['id']}] {entry['category']}: "
                    f"expected={entry['expected']}, predicted={entry['predicted']}"
                    f"{review_flag} quote={entry['quote']!r}"
                )
    else:
        print("\nNo mismatches or errors.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Run BriefReady evaluation set.")
    parser.add_argument(
        "--check-labels",
        action="store_true",
        help="Validate dataset schema and labels without calling Gemini.",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Only run the first N messages.",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=1.0,
        help="Seconds to pause between Gemini calls (default: 1.0).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Optional path to write JSON summary report.",
    )
    args = parser.parse_args()

    cases = load_dataset(DATASET_PATH)
    validate_dataset(cases)

    if args.check_labels:
        print(
            f"Dataset OK: {len(cases)} cases, "
            f"{len(cases) * len(SCOPING_CATEGORIES)} hand-labelled category statuses validated."
        )
        return 0

    if not get_gemini_api_key():
        print(
            "GEMINI_API_KEY is not set. Add it to .env or your shell environment "
            "to run live evaluation, or pass --check-labels to validate the dataset.",
            file=sys.stderr,
        )
        return 1

    selected_cases = cases[: args.limit] if args.limit else cases
    model = get_gemini_model()
    run_outputs: list[dict] = []

    print(f"Running {len(selected_cases)} evaluation cases against model '{model}'...")
    for index, case in enumerate(selected_cases, start=1):
        print(f"  [{index}/{len(selected_cases)}] {case['id']} — {case['title']}")
        try:
            raw_items = analyze_with_gemini(case["message"], model=model)
            verified_items = verify_items(raw_items, case["message"])
            brief = build_brief(verified_items)
            run_outputs.append({"items": verified_items, "brief": brief})
        except AnalysisError as exc:
            run_outputs.append({"error": exc.detail})
        except Exception as exc:  # pragma: no cover - safety net for eval runs
            run_outputs.append({"error": str(exc)})

        if args.delay > 0 and index < len(selected_cases):
            time.sleep(args.delay)

    summary = score_results(selected_cases, run_outputs)
    print_report(summary, model=model)

    if args.output:
        args.output.write_text(json.dumps(summary, indent=2), encoding="utf-8")
        print(f"\nSaved summary to {args.output}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
