"""
Direct Model Downloader for all-MiniLM-L6-v2.
Bypasses git-lfs / hf-xet symlink issues on Windows by streaming model weights directly into a local folder.
"""

import os
from pathlib import Path
import sys
import urllib.request

FILES = [
    "config.json",
    "config_sentence_transformers.json",
    "model.safetensors",
    "modules.json",
    "sentence_bert_config.json",
    "special_tokens_map.json",
    "tokenizer_config.json",
    "tokenizer.json",
    "vocab.txt",
    "1_Pooling/config.json",
]

BASE_URL = "https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/main/"
TARGET_DIR = Path(__file__).parent / "models" / "all-MiniLM-L6-v2"


def download():
    TARGET_DIR.mkdir(parents=True, exist_ok=True)
    (TARGET_DIR / "1_Pooling").mkdir(parents=True, exist_ok=True)

    print(f"Downloading all-MiniLM-L6-v2 directly to {TARGET_DIR}...")

    for f in FILES:
        dest = TARGET_DIR / f
        if dest.exists() and dest.stat().st_size > 0:
            print(f"[OK] {f} already exists ({dest.stat().st_size} bytes).")
            continue

        url = BASE_URL + f
        print(f"[DOWNLOADING] {f} ...", end="", flush=True)
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})

        try:
            with urllib.request.urlopen(req, timeout=30) as resp, open(dest, "wb") as out_file:
                total = int(resp.headers.get("Content-Length", 0))
                downloaded = 0
                chunk_size = 1024 * 1024  # 1MB
                while True:
                    chunk = resp.read(chunk_size)
                    if not chunk:
                        break
                    out_file.write(chunk)
                    downloaded += len(chunk)
                    if total > 0:
                        pct = int(downloaded / total * 100)
                        if pct % 20 == 0:
                            print(f" {pct}%", end="", flush=True)
            print(" [DONE]")
        except Exception as exc:
            print(f" [FAILED: {exc}]")
            if dest.exists():
                dest.unlink(missing_ok=True)
            return False

    print("\nAll model files downloaded successfully!")
    return True


if __name__ == "__main__":
    success = download()
    sys.exit(0 if success else 1)
