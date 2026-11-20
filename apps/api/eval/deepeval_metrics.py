"""Shared DeepEval metric setup and per-case serialization helpers."""

import os
from typing import Any, Dict, Iterable


def build_metrics(component: str) -> Dict[str, Any]:
    """Create RAG metrics using the API's configured Gemini model and key."""
    try:
        from deepeval.metrics import (
            AnswerRelevancyMetric,
            ContextualPrecisionMetric,
            ContextualRecallMetric,
            ContextualRelevancyMetric,
            FaithfulnessMetric,
            GEval,
        )
        from deepeval.metrics.community import CitationFaithfulnessMetric
        from deepeval.models import GeminiModel
        from deepeval.test_case import SingleTurnParams
    except ImportError as exc:
        raise RuntimeError(
            "DeepEval is not installed. Install API evaluation dependencies with "
            "`uv sync --extra eval`."
        ) from exc

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Set GEMINI_API_KEY in apps/api/.env to run DeepEval metrics.")
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    model_args = {"model": model_name, "api_key": api_key}
    # Gemini 3 models use Google's recommended default temperature; earlier
    # Gemini models get deterministic evaluation at temperature zero.
    if "gemini-3" not in model_name.lower():
        model_args["temperature"] = 0
    model = GeminiModel(**model_args)

    if component == "retriever":
        return {
            "contextual_relevancy": ContextualRelevancyMetric(
                threshold=0.5, model=model, include_reason=True, async_mode=False
            ),
            "contextual_precision": ContextualPrecisionMetric(
                threshold=0.5, model=model, include_reason=True, async_mode=False
            ),
            "contextual_recall": ContextualRecallMetric(
                threshold=0.5, model=model, include_reason=True, async_mode=False
            ),
        }

    if component not in {"generator", "pipeline"}:
        raise ValueError(f"Unknown RAG evaluation component: {component}")

    return {
        "faithfulness": FaithfulnessMetric(
            threshold=0.7, model=model, include_reason=True, async_mode=False
        ),
        "answer_relevancy": AnswerRelevancyMetric(
            threshold=0.5, model=model, include_reason=True, async_mode=False
        ),
        "reference_alignment": GEval(
            name="Transcript Reference Alignment",
            criteria=(
                "Judge whether the actual output answers the input question and conveys "
                "the key meaning of the expected transcript-derived output. Use the "
                "retrieval context as the factual source. Do not require exact wording. "
                "Do not reward claims absent from the retrieval context, and do not "
                "penalize concise answers that preserve the supported meaning."
            ),
            evaluation_params=[
                SingleTurnParams.INPUT,
                SingleTurnParams.ACTUAL_OUTPUT,
                SingleTurnParams.EXPECTED_OUTPUT,
                SingleTurnParams.RETRIEVAL_CONTEXT,
            ],
            threshold=0.7,
            model=model,
            async_mode=False,
        ),
        "citation_faithfulness": CitationFaithfulnessMetric(
            threshold=1.0, model=model, include_reason=True, async_mode=False
        ),
    }


def measure_case(metrics: Dict[str, Any], test_case: Any) -> Dict[str, Any]:
    """Run each metric independently and retain failures for troubleshooting."""
    results: Dict[str, Any] = {}
    for name, metric in metrics.items():
        try:
            metric.measure(test_case)
            results[name] = {
                "score": float(metric.score) if metric.score is not None else None,
                "success": bool(metric.success) if metric.success is not None else None,
                "reason": str(metric.reason or ""),
            }
        except Exception as exc:
            results[name] = {"score": None, "success": False, "error": f"{type(exc).__name__}: {exc}"}
    return results


def metric_means(case_results: Iterable[Dict[str, Any]]) -> Dict[str, Any]:
    """Compute per-metric means from successful DeepEval scores only."""
    totals: Dict[str, list[float]] = {}
    for result in case_results:
        for name, measurement in result.items():
            score = measurement.get("score")
            if isinstance(score, (int, float)):
                totals.setdefault(name, []).append(float(score))
    return {
        name: {"mean_score": sum(scores) / len(scores), "cases_scored": len(scores)}
        for name, scores in sorted(totals.items())
    }
