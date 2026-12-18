"""Tesseract OCR wrapper for scanned PDF pages and exam images."""

from __future__ import annotations

from pathlib import Path
from typing import Tuple


def ocr_image_file(image_path: str | Path, lang: str = "eng") -> Tuple[str, float]:
    """Run Tesseract OCR on an image file and return (text, mean_confidence)."""
    import pytesseract
    from PIL import Image

    image = Image.open(image_path)
    data = pytesseract.image_to_data(image, lang=lang, output_type=pytesseract.Output.DICT)
    text = pytesseract.image_to_string(image, lang=lang).strip()
    confidences = [int(c) for c in data.get("conf", []) if str(c).isdigit() and int(c) >= 0]
    mean_conf = (sum(confidences) / len(confidences) / 100.0) if confidences else 0.0
    return text, round(mean_conf, 3)


def ocr_pdf_page(pdf_path: str | Path, page_number: int, dpi: int = 300, lang: str = "eng") -> Tuple[str, float]:
    """Render a 1-indexed PDF page to an image via PyMuPDF and run Tesseract OCR."""
    import fitz
    import pytesseract
    from PIL import Image

    with fitz.open(pdf_path) as doc:
        page = doc[page_number - 1]
        pix = page.get_pixmap(dpi=dpi)
        image = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

    data = pytesseract.image_to_data(image, lang=lang, output_type=pytesseract.Output.DICT)
    text = pytesseract.image_to_string(image, lang=lang).strip()
    confidences = [int(c) for c in data.get("conf", []) if str(c).isdigit() and int(c) >= 0]
    mean_conf = (sum(confidences) / len(confidences) / 100.0) if confidences else 0.0
    return text, round(mean_conf, 3)
