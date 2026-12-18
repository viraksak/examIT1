"""PDF text extraction using PyMuPDF (fitz) with scanned-document detection."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List


@dataclass
class ExtractedPage:
    page_number: int
    text: str
    is_scanned: bool
    confidence: float


def extract_pdf_pages(pdf_path: str | Path, min_chars_for_digital: int = 35) -> List[ExtractedPage]:
    """
    Extract text page-by-page from a PDF using PyMuPDF.
    Flags pages with fewer than `min_chars_for_digital` characters as scanned
    so the OCR module can process them with Tesseract.
    """
    import fitz  # PyMuPDF

    path = Path(pdf_path)
    if not path.exists():
        raise FileNotFoundError(f"PDF file not found: {path}")

    pages: List[ExtractedPage] = []
    with fitz.open(path) as doc:
        for idx, page in enumerate(doc, start=1):
            text = page.get_text("text").strip()
            is_scanned = len(text) < min_chars_for_digital
            pages.append(
                ExtractedPage(
                    page_number=idx,
                    text=text,
                    is_scanned=is_scanned,
                    confidence=0.95 if not is_scanned else 0.0,
                )
            )
    return pages
