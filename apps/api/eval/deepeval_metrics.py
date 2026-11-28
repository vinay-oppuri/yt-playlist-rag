"""Shared DeepEval metric setup and per-case serialization helpers."""

import asyncio
import os
import re
import time
from typing import Any, Dict, Iterable, Optional


def _unwrap_exception(exc: BaseException) -> BaseException:
    """Extract the underlying API error when wrapped by tenacity RetryError."""
    last_attempt = getattr(exc, "last_attempt", None)
    if last_attempt is not None:
        try:
            inner = last_attempt.exception()
            if inner is not None:
                return inner
        except Exception:
            pass
    return exc.__cause__ or exc


def _extract_retry_delay(exc: BaseException) -> Optional[float]:
    text = f"{exc} {_unwrap_exception(exc)}"
    for pattern in (
        r"retry in (\d+(?:\.\d+)?)s",
        r"'retryDelay':\s*'(\d+(?:\.\d+)?)s'",
    ):
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return float(match.group(1))
    return None


def _is_retryable_gemini_error(exc: BaseException) -> bool:
    text = f"{exc} {_unwrap_exception(exc)}".upper()
    if "PERDAY" in text or "PER_DAY" in text or "LIMIT: 0" in text:
        return False
    return (
        "429" in text
        or "RESOURCE_EXHAUSTED" in text
        or "503" in text
        or "UNAVAILABLE" in text
    )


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

    class _RateLimitedGeminiModel(GeminiModel):
        """Wrap DeepEval's GeminiModel with RetryInfo backoff for free-tier RPM limits."""

        def _wait_for_retry(self, exc: BaseException, attempt: int) -> float:
            retry_delay = _extract_retry_delay(exc)
            if retry_delay is not None:
                return min(70.0, retry_delay + 1.5)
            return min(65.0, float(10 + 8 * attempt))

        def generate(self, prompt: str, schema: Any = None, audio: Any = None):
            max_retries = max(0, int(os.getenv("DEEPEVAL_MAX_RETRIES", "5")))
            min_interval = max(0.0, float(os.getenv("DEEPEVAL_MIN_INTERVAL_SEC", "0")))
            for attempt in range(max_retries + 1):
                if min_interval > 0:
                    time.sleep(min_interval)
                try:
                    return super().generate(prompt, schema=schema, audio=audio)
                except Exception as exc:
                    if attempt >= max_retries or not _is_retryable_gemini_error(exc):
                        raise _unwrap_exception(exc) from exc
                    wait_sec = self._wait_for_retry(exc, attempt)
                    print(
                        f"    [DeepEval Gemini] Transient error; waiting {wait_sec:.1f}s "
                        f"(retry {attempt + 1}/{max_retries})...",
                        flush=True,
                    )
                    time.sleep(wait_sec)
            raise RuntimeError("Unreachable DeepEval Gemini retry loop exit")

        async def a_generate(self, prompt: str, schema: Any = None, audio: Any = None):
            max_retries = max(0, int(os.getenv("DEEPEVAL_MAX_RETRIES", "5")))
            min_interval = max(0.0, float(os.getenv("DEEPEVAL_MIN_INTERVAL_SEC", "0")))
            for attempt in range(max_retries + 1):
                if min_interval > 0:
                    await asyncio.sleep(min_interval)
                try:
                    return await super().a_generate(prompt, schema=schema, audio=audio)
                except Exception as exc:
                    if attempt >= max_retries or not _is_retryable_gemini_error(exc):
                        raise _unwrap_exception(exc) from exc
                    wait_sec = self._wait_for_retry(exc, attempt)
                    print(
                        f"    [DeepEval Gemini] Transient error; waiting {wait_sec:.1f}s "
                        f"(retry {attempt + 1}/{max_retries})...",
                        flush=True,
                    )
                    await asyncio.sleep(wait_sec)
            raise RuntimeError("Unreachable DeepEval Gemini async retry loop exit")

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Set GEMINI_API_KEY in apps/api/.env to run DeepEval metrics.")
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    model_args = {"model": model_name, "api_key": api_key}
    # Gemini 3 models use Google's recommended default temperature; earlier
    # Gemini models get deterministic evaluation at temperature zero.
    if "gemini-3" not in model_name.lower():
        model_args["temperature"] = 0
    model = _RateLimitedGeminiModel(**model_args)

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
        started = time.perf_counter()
        print(f"    [DeepEval] Measuring {name}...", flush=True)
        try:
            metric.measure(test_case)
            elapsed = time.perf_counter() - started
            score_val = float(metric.score) if metric.score is not None else None
            print(f"    [DeepEval] {name} -> score={score_val} ({elapsed:.1f}s)", flush=True)
            results[name] = {
                "score": score_val,
                "success": bool(metric.success) if metric.success is not None else None,
                "reason": str(metric.reason or ""),
            }
        except Exception as exc:
            elapsed = time.perf_counter() - started
            print(
                f"    [DeepEval] {name} -> ERROR {type(exc).__name__} ({elapsed:.1f}s)",
                flush=True,
            )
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
