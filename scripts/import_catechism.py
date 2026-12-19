#!/usr/bin/env python3
"""
Standalone importer helper for Classical Liberal Arts Academy (THL-111)
Baltimore Catechism I lessons.

Fetches a CLAA lesson URL (or reads pasted HTML/text from a file or stdin),
parses Q&A pairs, auto-splits answers into 2-7 natural phrases, and writes
a clean sharded JSON payload to data/lessons/lesson-XX.json.

Example:
  python scripts/import_catechism.py \
    --url https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-02-the-apostles-creed/ \
    --lesson 2 \
    --title "The Apostles' Creed"

  python scripts/import_catechism.py \
    --input pasted_lesson.txt \
    --lesson 2 \
    --title "The Apostles' Creed"
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from typing import List, Tuple


class _TextExtractor(HTMLParser):
    """Minimal stdlib HTML-to-text converter preserving block line breaks."""

    _BLOCK_TAGS = {
        "p", "div", "br", "li", "h1", "h2", "h3", "h4", "h5", "h6",
        "tr", "blockquote", "section", "article",
    }
    _SKIP_TAGS = {"script", "style", "noscript", "svg", "nav", "footer", "header"}

    def __init__(self) -> None:
        super().__init__()
        self._parts: List[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        if t in self._SKIP_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth == 0 and t in self._BLOCK_TAGS:
            self._parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in self._SKIP_TAGS and self._skip_depth > 0:
            self._skip_depth -= 1
            return
        if self._skip_depth == 0 and t in self._BLOCK_TAGS:
            self._parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self._parts.append(data)

    def get_text(self) -> str:
        raw = html.unescape("".join(self._parts))
        raw = raw.replace("\xa0", " ")
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in raw.splitlines()]
        return "\n".join(line for line in lines if line)


def html_to_text(raw: str) -> str:
    if "<" in raw and ">" in raw:
        parser = _TextExtractor()
        parser.feed(raw)
        return parser.get_text()
    return raw.strip()


def fetch_url(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "LanternMemoryImporter/1.0 (+https://pages.github.com)"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-") or "lesson"


def split_into_phrases(text: str, min_phrases: int = 2, max_phrases: int = 7) -> List[str]:
    """Auto-split an answer into 2-7 breathable natural phrases."""
    clean = re.sub(r"\s+", " ", text).strip()
    if not clean:
        return []

    words = clean.split()
    if len(words) <= 3:
        return [clean] if len(words) == 1 else [" ".join(words[:-1]), words[-1]]

    # First split after natural punctuation pauses (; : , . ! ?).
    parts = [p.strip() for p in re.split(r"(?<=[,;:.!?])\s+", clean) if p.strip()]

    # If still a single chunk or very long chunks, break gently on conjunctions.
    conj_re = re.compile(r"\s+(?=(?:and|or|but|because|that|who|which|when|in order to)\b)", re.I)
    expanded: List[str] = []
    for part in parts:
        if len(part.split()) > 8:
            sub = [s.strip() for s in conj_re.split(part) if s.strip()]
            expanded.extend(sub)
        else:
            expanded.append(part)
    parts = expanded

    # If still only 1 phrase, split roughly in half at a word boundary.
    if len(parts) < min_phrases and len(words) >= 2:
        mid = max(1, len(words) // 2)
        parts = [" ".join(words[:mid]), " ".join(words[mid:])]

    # Merge shortest adjacent pairs if we exceed max_phrases (keeps <= 7 phrases).
    while len(parts) > max_phrases:
        best_idx = 0
        best_len = 10**9
        for i in range(len(parts) - 1):
            combined = len(parts[i]) + len(parts[i + 1])
            if combined < best_len:
                best_len = combined
                best_idx = i
        parts[best_idx : best_idx + 2] = [f"{parts[best_idx]} {parts[best_idx + 1]}"]

    return parts


def parse_qa_pairs(text: str) -> List[Tuple[str, str, str]]:
    """
    Parse Baltimore Catechism Q&A pairs from normalized plain text.
    Supports patterns like:
      - "Q. 1. Who made the world? A. God made the world."
      - "1. Q. Who made the world? A. God made the world."
      - "Q: ... A: ..."
      - "1. Who made the world? \n God made the world."
    Returns list of (title, question, answer).
    """
    normalized = re.sub(r"\r\n?", "\n", text).strip()
    pairs: List[Tuple[str, str, str]] = []

    # Pattern 1: Explicit Q./Q: ... A./A: pairs (most reliable for CLAA & BC1).
    qa_re = re.compile(
        r"(?:^|\n)\s*(?:(\d+)\.\s*)?Q\.?\s*(?:(\d+)\.?\s*)?[:.\-]?\s*(.+?)\s+"
        r"A\.?[:.\-]?\s*(.+?)(?=(?:\n\s*(?:\d+\.\s*)?Q\.?\s*[:.\-\d])|\Z)",
        re.S | re.I,
    )
    for m in qa_re.finditer(normalized):
        num = m.group(1) or m.group(2) or str(len(pairs) + 1)
        question = re.sub(r"\s+", " ", m.group(3)).strip()
        answer = re.sub(r"\s+", " ", m.group(4)).strip()
        if question and answer:
            pairs.append((f"Q{num}", question, answer))

    if pairs:
        return pairs

    # Pattern 2: Numbered question ending in '?' followed by answer on the next line.
    lines = [ln.strip() for ln in normalized.splitlines() if ln.strip()]
    i = 0
    while i < len(lines) - 1:
        m = re.match(r"^(\d+)\.\s*(.+\?)$", lines[i])
        if m:
            num = m.group(1)
            question = m.group(2).strip()
            answer = lines[i + 1].strip()
            answer = re.sub(r"^A\.?[:.\-]?\s*", "", answer, flags=re.I)
            if answer and not re.match(r"^\d+\.\s*.+\?$", answer):
                pairs.append((f"Q{num}", question, answer))
                i += 2
                continue
        i += 1

    return pairs


def build_lesson_payload(
    lesson_num: int,
    title: str,
    slug: str,
    source_url: str,
    qa_pairs: List[Tuple[str, str, str]],
) -> dict:
    padded_lesson = f"{lesson_num:02d}"
    items = []
    for idx, (label, prompt, answer) in enumerate(qa_pairs, start=1):
        padded_q = f"{idx:02d}"
        items.append(
            {
                "id": f"bc1-l{padded_lesson}-q{padded_q}",
                "track": "catechism",
                "lesson": lesson_num,
                "title": label,
                "prompt": prompt,
                "text": answer,
                "phrases": split_into_phrases(answer),
            }
        )

    return {
        "lesson": lesson_num,
        "title": f"Lesson {padded_lesson}: {title}",
        "slug": slug,
        "sourceUrl": source_url,
        "items": items,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Import a CLAA Baltimore Catechism I lesson into data/lessons/lesson-XX.json"
    )
    src = parser.add_mutually_exclusive_group(required=True)
    src.add_argument("--url", help="CLAA lesson URL to fetch")
    src.add_argument("--input", help="Local HTML or text file containing Q&A pairs")
    src.add_argument("--stdin", action="store_true", help="Read pasted HTML or text from stdin")

    parser.add_argument("--lesson", type=int, required=True, help="Lesson number (e.g., 2)")
    parser.add_argument("--title", default="", help="Lesson title (e.g., \"The Apostles' Creed\")")
    parser.add_argument("--slug", default="", help="URL slug (optional)")
    parser.add_argument("--output", default="", help="Output JSON path (defaults to data/lessons/lesson-XX.json)")
    args = parser.parse_args()

    source_url = args.url or ""
    if args.url:
        raw = fetch_url(args.url)
    elif args.input:
        raw = Path(args.input).read_text(encoding="utf-8")
    else:
        raw = sys.stdin.read()

    plain_text = html_to_text(raw)
    qa_pairs = parse_qa_pairs(plain_text)

    if not qa_pairs:
        print(
            "Error: No Q&A pairs found. Ensure the input contains patterns like 'Q. ... A. ...'.",
            file=sys.stderr,
        )
        return 1

    padded = f"{args.lesson:02d}"
    title = args.title.strip() or f"Lesson {padded}"
    slug = args.slug.strip() or f"baltimore-catechism-i-lesson-{padded}-{slugify(title)}"
    output_path = Path(args.output) if args.output else Path("data/lessons") / f"lesson-{padded}.json"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    payload = build_lesson_payload(args.lesson, title, slug, source_url, qa_pairs)
    output_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Wrote {len(payload['items'])} Q&A items to {output_path}")
    print("\nAdd this entry to CATECHISM_LESSONS in js/data.js:\n")
    index_entry = {
        "lesson": args.lesson,
        "title": title,
        "slug": slug,
        "sourceUrl": source_url,
        "file": str(output_path).replace("\\", "/"),
        "itemCount": len(payload["items"]),
    }
    print(json.dumps(index_entry, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
