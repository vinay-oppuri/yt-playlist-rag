"""Evaluate grounded answer generation against frozen transcript excerpts.

This is a component evaluation: it bypasses retrieval and feeds fixed evidence
to the same prompt, model dispatcher, and citation validator used by the API.
DeepEval then scores answer faithfulness, question relevance, and reference alignment.

Run from apps/api:
    uv run python eval/eval_generator.py --json-out eval/generator_report.json
"""

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, List

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.generator import (
    REFUSAL_MESSAGE,
    SYSTEM_PROMPT,
    build_excerpts_context,
    dispatch_llm,
    filter_and_renumber_citations,
)
from eval.deepeval_metrics import build_metrics, measure_case, metric_means


def _is_expected_citation(case: Dict[str, Any], citations: List[Dict[str, Any]]) -> bool:
    video_id = case.get("expected_video_id")
    around = case.get("expected_around_sec")
    if not video_id or around is None:
        return bool(citations)
    tolerance = int(case.get("tolerance_sec", 60))
    return any(
        citation.get("video_id") == video_id
        and abs(int(citation.get("start_sec", 0)) - int(around)) <= tolerance
        for citation in citations
    )


def run_eval(
    dataset: str,
    output: str,
    group: str | None,
    include_draft: bool,
    skip_deepeval: bool = False,
) -> int:
    source = Path(dataset)
    try:
        cases = json.loads(source.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"[ERROR] Cannot load generator dataset: {exc}", file=sys.stderr)
        return 2
    if not isinstance(cases, list):
        print("[ERROR] Generator dataset must be a JSON list.", file=sys.stderr)
        return 2

    selected = [
        case for case in cases
        if isinstance(case, dict)
        and case.get("question")
        and isinstance(case.get("evidence"), list)
        and (group is None or case.get("group") == group)
        and (include_draft or case.get("review_status") != "draft")
    ]
    if not selected:
        print("[WARN] No generator cases selected.")
        return 0

    os.environ.setdefault("GEMINI_MAX_RETRIES", "6")
    try:
        metrics = {} if skip_deepeval else build_metrics("generator")
    except RuntimeError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 2

    reports = []
    passes = 0
    expected_answerable = 0
    citation_structure_valid = 0
    expected_citation_matches = 0
    expected_refusals = 0
    correct_refusals = 0
    measurements = []
    for index, case in enumerate(selected, start=1):
        print(f"\n[{index}/{len(selected)}] Evaluating generator: {case['question']}", flush=True)
        evidence = case["evidence"]
        expected_refusal = case.get("expected_refusal") is True
        expected_answerable += int(not expected_refusal)
        expected_refusals += int(expected_refusal)
        prompt = f"EXCERPTS:\n{build_excerpts_context(evidence)}\n\nQUESTION: {case['question']}"
        try:
            raw_answer, provider, model = dispatch_llm(SYSTEM_PROMPT, prompt)
            print(f"  [LLM] provider={provider}, model={model}", flush=True)
            refusal_returned = REFUSAL_MESSAGE.lower() in raw_answer.lower()
            normalized_answer, citations = filter_and_renumber_citations(raw_answer, evidence)
            citation_ok = _is_expected_citation(case, citations)
            citation_structure_valid += int(bool(citations))
            expected_citation_matches += int(citation_ok and not expected_refusal)
            correct_refusals += int(refusal_returned and expected_refusal)
            metric_results = {}
            if metrics and not expected_refusal and provider not in (None, "none"):
                from deepeval.test_case import LLMTestCase

                citation_context = []
                for citation in sorted(citations, key=lambda item: item.get("citation_index", 0)):
                    matched_evidence = next((
                        item for item in evidence
                        if item.get("video_id") == citation.get("video_id")
                        and int(item.get("link_sec", item.get("start", 0)))
                        == int(citation.get("start_sec", 0))
                    ), None)
                    citation_context.append(
                        str((matched_evidence or {}).get("body") or citation.get("preview", ""))
                    )

                test_case = LLMTestCase(
                    input=case["question"],
                    actual_output=normalized_answer or raw_answer,
                    expected_output=case.get("reference_answer", ""),
                    retrieval_context=citation_context,
                )
                metric_results = measure_case(metrics, test_case) if metrics else {}
                if metric_results:
                    measurements.append(metric_results)
            deepeval_pass = bool(metric_results) and all(
                value.get("success") is True for value in metric_results.values()
            )
            passed = (
                refusal_returned
                if expected_refusal
                else provider not in (None, "none")
                and bool(normalized_answer)
                and bool(citations)
                and citation_ok
                and (skip_deepeval or deepeval_pass)
            )
            report = {
                "case_id": case.get("case_id"),
                "group": case.get("group"),
                "question": case["question"],
                "review_status": case.get("review_status"),
                "expected_refusal": expected_refusal,
                "answer": normalized_answer or raw_answer,
                "provider": provider,
                "model": model,
                "citation_structure_valid": bool(citations),
                "expected_citation_match": citation_ok,
                "passed_automated_checks": passed,
                "expected_claims": case.get("expected_claims", []),
                "reference_answer": case.get("reference_answer", ""),
                "answer_source": case.get("answer_source"),
                "citations": citations,
                "deepeval_metrics": metric_results,
                "human_review": {"factual_support": None, "citation_entailment": None, "notes": ""},
            }
        except Exception as exc:
            passed = False
            report = {
                "case_id": case.get("case_id"),
                "group": case.get("group"),
                "question": case["question"],
                "review_status": case.get("review_status"),
                "passed_automated_checks": False,
                "error": f"{type(exc).__name__}: {exc}",
                "expected_claims": case.get("expected_claims", []),
                "human_review": {"factual_support": None, "citation_entailment": None, "notes": ""},
            }
        passes += int(passed)
        reports.append(report)
        print(f"{index}: {'PASS' if passed else 'REVIEW'} | {case['question']}", flush=True)

    target = Path(output)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({
        "evaluation": "generator_component",
        "dataset": str(source),
        "case_count": len(selected),
        "automated_passes": passes,
        "metrics": {
            "citation_structure_rate": (
                citation_structure_valid / expected_answerable if expected_answerable else None
            ),
            "expected_citation_match_rate": (
                expected_citation_matches / expected_answerable if expected_answerable else None
            ),
            "refusal_accuracy": correct_refusals / expected_refusals if expected_refusals else None,
            "answerable_cases": expected_answerable,
            "refusal_cases": expected_refusals,
        },
        "deepeval_metric_means": metric_means(measurements),
        "limitations": [
            "DeepEval scores are heuristic and are not proof of semantic entailment.",
            "A person must review each factual claim and whether its citation supports it.",
        ],
        "cases": reports,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Automated checks: {passes}/{len(selected)}; report: {target}")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate answer generation from frozen transcript evidence")
    parser.add_argument("--dataset", default="eval/generator.json")
    parser.add_argument("--json-out", default="eval/generator_report.json")
    parser.add_argument("--group")
    parser.add_argument("--include-draft", action="store_true")
    parser.add_argument("--skip-deepeval", action="store_true", help="Skip DeepEval metrics (useful for testing generation without metric calls)")
    args = parser.parse_args()
    raise SystemExit(run_eval(args.dataset, args.json_out, args.group, args.include_draft, args.skip_deepeval))
