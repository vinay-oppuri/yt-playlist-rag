"""Named entry point for the end-to-end RAG pipeline evaluator.

The implementation remains in eval_answers.py for backward compatibility.
"""

import runpy
from pathlib import Path


if __name__ == "__main__":
    runpy.run_path(str(Path(__file__).with_name("eval_answers.py")), run_name="__main__")
