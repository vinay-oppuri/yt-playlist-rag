"""Run end-to-end retrieval-plus-generation pipeline evaluation.

Running this script may make one answer-generation request and multiple DeepEval
metric calls per qualifying case. It does not JIT transcribe videos or stop
background ingestion by default. Metric scores are heuristic; reviewers must
check each claim and citation in the saved JSON report.

Run from apps/api:
    uv run python eval/eval_answers.py --group campusx_fastapi
"""

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.generator import generate_answer
from src.vector_store import get_vector_store
from eval.deepeval_metrics import build_metrics, measure_case, metric_means


def citation_matches(case: Dict[str, Any], citations: List[Dict[str, Any]]) -> bool:
    expected_video_id = case.get("expected_video_id")
    expected_second = case.get("expected_around_sec")
    tolerance = int(case.get("tolerance_sec", 60))
    if not expected_video_id or expected_second is None:
        return bool(citations)
    return any(
        citation.get("video_id") == expected_video_id
        and abs(int(citation.get("start_sec", 0)) - int(expected_second)) <= tolerance
        for citation in citations
    )


def run_eval(
    golden_path: str,
    output_path: str,
    group: Optional[str],
    playlist_id: Optional[str],
    collection: str,
    videos_collection: str,
    top_k: int,
    min_score: float,
    enable_jit: bool,
    disable_reranker: bool,
    strict: bool,
    include_draft: bool = False,
    skip_deepeval: bool = False,
) -> int:
    source = Path(golden_path)
    try:
        cases = json.loads(source.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"[ERROR] Could not load answer cases: {exc}", file=sys.stderr)
        return 2
    if not isinstance(cases, list):
        print("[ERROR] Answer cases must be a JSON list.", file=sys.stderr)
        return 2

    available_groups = sorted({
        str(case["group"])
        for case in cases if isinstance(case, dict) and case.get("group")
    })
    if group and group not in available_groups:
        print(f"[ERROR] Unknown group '{group}'. Available groups: {', '.join(available_groups)}", file=sys.stderr)
        return 2
    selected = [
        case for case in cases
        if isinstance(case, dict) and case.get("question")
        and (group is None or case.get("group") == group)
        and (include_draft or case.get("review_status") != "draft")
    ]
    if not selected:
        print("[WARN] No answer cases selected.")
        return 0

    store = get_vector_store()
    if disable_reranker:
        store._reranker_model_name = "none"

    os.environ.setdefault("GEMINI_MAX_RETRIES", "6")
    try:
        metrics = {} if skip_deepeval else build_metrics("pipeline")
    except RuntimeError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 2

    reports: List[Dict[str, Any]] = []
    automated_passes = 0
    judged_cases = 0
    metric_measurements = []
    print(f"\nRunning {len(selected)} answer cases (group={group or 'all'})\n", flush=True)
    for index, case in enumerate(selected, start=1):
        question = str(case["question"]).strip()
        print(f"\n[{index}/{len(selected)}] Evaluating pipeline: {question}", flush=True)
        try:
            result = generate_answer(
                question=question,
                collection_name=collection,
                videos_collection=videos_collection,
                top_k=top_k,
                min_score=min_score,
                filter_playlist_id=case.get("playlist_id") or playlist_id,
                enable_jit=enable_jit,
                interrupt_background_ingest=False,
            )
            citations = result.get("citations", [])
            citation_match = citation_matches(case, citations)
            expected_refusal = case.get("expect_refusal") is True
            metric_results = {}
            if (
                not expected_refusal
                and metrics
                and result.get("provider") not in (None, "none")
                and citations
            ):
                from deepeval.test_case import LLMTestCase

                evidence = [str(item.get("preview", "")) for item in citations]
                test_case = LLMTestCase(
                    input=question,
                    actual_output=result.get("answer", ""),
                    expected_output=case.get("reference_answer", ""),
                    retrieval_context=evidence,
                )
                metric_results = measure_case(metrics, test_case)
                metric_measurements.append(metric_results)
                judged_cases += 1
            deepeval_pass = bool(metric_results) and all(
                value.get("success") is True for value in metric_results.values()
            )
            if expected_refusal:
                automated_pass = bool(result.get("refused") and not citations)
            else:
                automated_pass = bool(
                    result.get("provider") not in (None, "none")
                    and result.get("grounded")
                    and not result.get("refused")
                    and citation_match
                    and (skip_deepeval or deepeval_pass)
                )
            automated_passes += int(automated_pass)
            report_case = {
                "question": question,
                "group": case.get("group"),
                "answer": result.get("answer", ""),
                "provider": result.get("provider"),
                "model": result.get("model"),
                "grounded": result.get("grounded"),
                "refused": result.get("refused"),
                "automated_citation_match": citation_match,
                "automated_pass": automated_pass,
                "expected_video_id": case.get("expected_video_id"),
                "expected_around_sec": case.get("expected_around_sec"),
                "expected_claims": case.get("expected_claims", []),
                "reference_answer": case.get("reference_answer", ""),
                "answer_source": case.get("answer_source"),
                "expected_refusal": expected_refusal,
                "citations": citations,
                "deepeval_metrics": metric_results,
                "human_review": {
                    "factual_support": None,
                    "citation_support": None,
                    "notes": "",
                },
            }
            print(f"{index}: {'PASS' if automated_pass else 'REVIEW'} | {question}", flush=True)
        except Exception as exc:
            report_case = {
                "question": question,
                "group": case.get("group"),
                "automated_pass": False,
                "error": str(exc),
                "expected_claims": case.get("expected_claims", []),
                "human_review": {
                    "factual_support": None,
                    "citation_support": None,
                    "notes": "",
                },
            }
            print(f"{index}: ERROR | {question} | {exc}", flush=True)
        reports.append(report_case)

    report = {
        "group": group,
        "playlist_id": playlist_id,
        "collection": collection,
        "top_k": top_k,
        "min_score": min_score,
        "jit_enabled": enable_jit,
        "case_count": len(selected),
        "automated_passes": automated_passes,
        "deepeval_metrics": {
            "judged_cases": judged_cases,
            "means": metric_means(metric_measurements),
        },
        "note": "DeepEval metric scores are heuristic, not proof of entailment; human review is still required.",
        "cases": reports,
    }
    target = Path(output_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Automated checks passed: {automated_passes}/{len(selected)}")
    print(f"Human-review report saved to {target}")
    print("Review factual support and citation entailment manually.")
    return int(strict and automated_passes != len(selected))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate end-to-end retrieval and grounded answer generation")
    parser.add_argument("--golden", default="eval/pipeline.json")
    parser.add_argument("--json-out", default="eval/answer_report.json")
    parser.add_argument("--group")
    parser.add_argument("--playlist-id")
    parser.add_argument("--collection", default="yt_transcripts")
    parser.add_argument("--videos-collection", default="yt_videos")
    parser.add_argument("--top-k", type=int, default=5)
    parser.add_argument("--min-score", type=float, default=0.50)
    parser.add_argument("--enable-jit", action="store_true")
    parser.add_argument("--disable-reranker", action="store_true")
    parser.add_argument("--strict", action="store_true")
    parser.add_argument("--include-draft", action="store_true", help="Include generated cases that still need human review")
    parser.add_argument("--skip-deepeval", action="store_true", help="Skip DeepEval metrics")
    args = parser.parse_args()
    if args.top_k < 1 or not 0 <= args.min_score <= 1:
        parser.error("--top-k must be positive and --min-score must be between 0 and 1")
    raise SystemExit(run_eval(
        golden_path=args.golden,
        output_path=args.json_out,
        group=args.group,
        playlist_id=args.playlist_id,
        collection=args.collection,
        videos_collection=args.videos_collection,
        top_k=args.top_k,
        min_score=args.min_score,
        enable_jit=args.enable_jit,
        disable_reranker=args.disable_reranker,
        strict=args.strict,
        include_draft=args.include_draft,
        skip_deepeval=args.skip_deepeval,
    ))
