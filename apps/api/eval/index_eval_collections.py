"""Index cached golden-set transcripts into isolated Qdrant eval collections.

Usage from apps/api:
    uv run python eval/index_eval_collections.py
"""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Set

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.chunker import chunk_transcript
from src.retrieval import _resolve_profiles_collection
from src.vector_store import get_vector_store

EVAL_DIR = Path(__file__).resolve().parent
TRANSCRIPT_DIR = EVAL_DIR.parent / "data" / "transcripts"


def _collect_eval_videos(datasets: List[str]) -> Dict[str, Dict[str, Any]]:
    """Collect unique benchmark video IDs and optional playlist IDs from datasets."""
    videos: Dict[str, Dict[str, Any]] = {}
    for name in datasets:
        path = EVAL_DIR / name
        if not path.exists():
            continue
        cases = json.loads(path.read_text(encoding="utf-8"))
        for case in cases:
            if not isinstance(case, dict):
                continue
            vid = case.get("expected_video_id")
            if vid and vid not in videos:
                videos[str(vid)] = {
                    "video_id": str(vid),
                    "playlist_id": case.get("playlist_id"),
                }
            for item in case.get("expected_video_ids") or []:
                if item and item not in videos:
                    videos[str(item)] = {
                        "video_id": str(item),
                        "playlist_id": case.get("playlist_id"),
                    }
    return videos


def index_eval_collections(
    collection: str = "eval_yt_transcripts",
    videos_collection: str = "eval_yt_videos",
    datasets: List[str] | None = None,
) -> int:
    """Populate isolated Qdrant collections from local cached transcript JSON files."""
    target_datasets = datasets or ["retriever.json", "pipeline.json"]
    videos = _collect_eval_videos(target_datasets)
    if not videos:
        print("[WARN] No expected_video_id entries found in eval datasets.")
        return 0

    store = get_vector_store()
    profiles_collection = _resolve_profiles_collection(collection)
    store.ensure_collection(collection)
    store.ensure_collection(videos_collection)
    store.ensure_collection(profiles_collection)

    indexed = 0
    skipped = 0
    missing: Set[str] = set()
    for video_id, meta in sorted(videos.items()):
        cache_file = TRANSCRIPT_DIR / f"{video_id}.json"
        if not cache_file.exists():
            missing.add(video_id)
            continue

        payload = json.loads(cache_file.read_text(encoding="utf-8"))
        title = str(payload.get("title") or f"Video {video_id}")
        playlist_id = meta.get("playlist_id")
        if store.is_video_transcribed(video_id, collection_name=collection):
            store.ensure_video_profile(
                video_id=video_id,
                transcripts_collection=collection,
                videos_collection=videos_collection,
                profiles_collection=profiles_collection,
                playlist_id=playlist_id,
            )
            skipped += 1
            continue

        segments = payload.get("segments") or []
        extra_meta = {"playlist_id": playlist_id} if playlist_id else {}
        chunks = chunk_transcript(
            segments=segments,
            video_id=video_id,
            video_title=title,
            target_words=180,
            overlap_words=35,
            extra_metadata=extra_meta,
        )
        upserted = store.upsert_chunks(chunks=chunks, collection_name=collection)
        store.upsert_videos(
            [
                {
                    "video_id": video_id,
                    "title": title,
                    "url": f"https://www.youtube.com/watch?v={video_id}",
                    "playlist_id": playlist_id,
                    "is_transcribed": upserted > 0,
                    "chunks_count": upserted,
                    "status": "success",
                }
            ],
            collection_name=videos_collection,
        )
        store.ensure_video_profile(
            video_id=video_id,
            transcripts_collection=collection,
            videos_collection=videos_collection,
            profiles_collection=profiles_collection,
            playlist_id=playlist_id,
        )
        indexed += 1
        print(f"[Eval Indexer] Indexed {video_id} ({upserted} chunks) -> {collection}")

    print(
        f"Eval indexing complete: indexed={indexed}, already_present={skipped}, "
        f"missing_cache={len(missing)}, collections=({collection}, {videos_collection}, {profiles_collection})"
    )
    return 1 if missing else 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Index cached benchmark transcripts into eval Qdrant collections")
    parser.add_argument("--collection", default="eval_yt_transcripts")
    parser.add_argument("--videos-collection", default="eval_yt_videos")
    args = parser.parse_args()
    raise SystemExit(
        index_eval_collections(
            collection=args.collection,
            videos_collection=args.videos_collection,
        )
    )
