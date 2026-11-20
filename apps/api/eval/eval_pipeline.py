"""Named entry point for end-to-end retrieval and answer evaluation."""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from eval_answers import run_eval


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate end-to-end retrieval and grounded answer generation")
    parser.add_argument("--golden", default="eval/pipeline.json")
    parser.add_argument("--json-out", default="eval/pipeline_report.json")
    parser.add_argument("--group")
    parser.add_argument("--playlist-id")
    parser.add_argument("--collection", default="yt_transcripts")
    parser.add_argument("--videos-collection", default="yt_videos")
    parser.add_argument("--top-k", type=int, default=5)
    parser.add_argument("--min-score", type=float, default=0.50)
    parser.add_argument("--enable-jit", action="store_true")
    parser.add_argument("--disable-reranker", action="store_true")
    parser.add_argument("--strict", action="store_true")
    parser.add_argument("--include-draft", action="store_true")
    parser.add_argument("--skip-deepeval", action="store_true")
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
