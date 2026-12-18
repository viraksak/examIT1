"""CLI background worker entry point for examIT1 PDF & OCR extraction."""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict
from pathlib import Path
from typing import List, Tuple

from processing.extraction.pdf_extractor import extract_pdf_pages
from processing.ocr.tesseract_ocr import ocr_image_file, ocr_pdf_page
from processing.parsing.qcm_parser import parse_qcm_pages


def process_document(file_path: str | Path, lang: str = "eng") -> dict:
    """Process a PDF or image exam file end-to-end and return JSON-serializable output."""
    path = Path(file_path)
    suffix = path.suffix.lower()
    pages_payload: List[dict] = []
    parser_input: List[Tuple[int, str]] = []
    ocr_applied = False

    if suffix == ".pdf":
        extracted = extract_pdf_pages(path)
        for page in extracted:
            text = page.text
            conf = page.confidence
            if page.is_scanned:
                text, conf = ocr_pdf_page(path, page.page_number, lang=lang)
                ocr_applied = True
            pages_payload.append(
                {
                    "page_number": page.page_number,
                    "is_scanned": page.is_scanned,
                    "confidence": conf,
                    "extracted_text": text,
                }
            )
            parser_input.append((page.page_number, text))
    elif suffix in {".jpg", ".jpeg", ".png"}:
        text, conf = ocr_image_file(path, lang=lang)
        ocr_applied = True
        pages_payload.append(
            {
                "page_number": 1,
                "is_scanned": True,
                "confidence": conf,
                "extracted_text": text,
            }
        )
        parser_input.append((1, text))
    else:
        raise ValueError(f"Unsupported file extension: {suffix}")

    questions = parse_qcm_pages(parser_input)
    return {
        "file_name": path.name,
        "page_count": len(pages_payload),
        "ocr_applied": ocr_applied,
        "status": "needs_review" if questions else "extracted",
        "pages": pages_payload,
        "questions": [asdict(q) for q in questions],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="examIT1 PDF/OCR QCM extraction worker")
    parser.add_argument("input_file", help="Path to PDF or exam image")
    parser.add_argument("--lang", default="eng", help="Tesseract OCR language (e.g. eng, fra)")
    parser.add_argument("--output", help="Optional JSON output file path")
    args = parser.parse_args()

    result = process_document(args.input_file, lang=args.lang)
    serialized = json.dumps(result, indent=2, ensure_ascii=False)
    if args.output:
        Path(args.output).write_text(serialized, encoding="utf-8")
    else:
        print(serialized)


if __name__ == "__main__":
    main()
