"""QCM question, option, and explicit answer-key parser.

Strict product rule: Never fabricate answers or explanations.
Questions without an explicit answer key remain unverified with empty detected_answers.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Dict, List, Sequence, Tuple

QUESTION_START_RE = re.compile(
    r"^(?:(?:Question|Q\.?|Exercice|Ex\.?)\s*)?(\d{1,3})\s*[.):\-]\s+(.+)$",
    re.IGNORECASE,
)
OPTION_START_RE = re.compile(r"^\(?([A-F])\s*[.):\-]\s+(.+)$")
INLINE_ANSWER_RE = re.compile(
    r"^(?:Answer|Correct\s*Answer|R[eé]ponse)\s*[:\-]\s*([A-F](?:\s*[,&/]\s*[A-F])*)",
    re.IGNORECASE,
)
ANSWER_KEY_HEADER_RE = re.compile(r"^(?:answer\s+key|solutions?|corrig[eé])\s*:?$", re.IGNORECASE)
ANSWER_KEY_PAIR_RE = re.compile(r"(\d{1,3})\s*[.):\-]\s*([A-F](?:\s*[,&/]\s*[A-F])*)", re.IGNORECASE)


@dataclass
class ParsedOption:
    label: str
    text: str


@dataclass
class ParsedQuestion:
    question_number: int
    text: str
    question_type: str
    options: List[ParsedOption] = field(default_factory=list)
    source_page: int = 1
    detected_answers: List[str] = field(default_factory=list)
    verification_status: str = "unverified"


def parse_qcm_pages(pages: Sequence[Tuple[int, str]]) -> List[ParsedQuestion]:
    """Parse (page_number, text) tuples into structured QCM questions."""
    full_text = "\n".join(text for _, text in pages)
    global_keys: Dict[int, List[str]] = {}

    key_match = re.search(r"(?:answer\s+key|solutions?|corrig[eé])\s*:?([\s\S]{0,2000})$", full_text, re.IGNORECASE)
    if key_match:
        for q_num_str, ans_str in ANSWER_KEY_PAIR_RE.findall(key_match.group(1)):
            labels = [lbl for lbl in re.split(r"[,&/\s]+", ans_str.upper()) if lbl]
            if labels:
                global_keys[int(q_num_str)] = labels

    results: List[ParsedQuestion] = []
    current_num: int | None = None
    current_lines: List[str] = []
    current_options: List[ParsedOption] = []
    current_page = 1
    inline_answers: List[str] = []
    in_answer_key = False

    def flush() -> None:
        nonlocal current_num, current_lines, current_options, inline_answers
        if current_num is None:
            return
        statement = re.sub(r"\s+", " ", " ".join(current_lines)).strip()
        if not statement:
            current_num = None
            return

        options = list(current_options)
        q_type = "multiple_choice"
        if not options and re.search(r"\b(true\s+or\s+false|vrai\s+ou\s+faux)\b", statement, re.IGNORECASE):
            q_type = "true_false"
            options = [ParsedOption("A", "True"), ParsedOption("B", "False")]
        elif len(options) == 2 and all(
            re.match(r"^(true|false|vrai|faux)$", o.text.strip(), re.IGNORECASE) for o in options
        ):
            q_type = "true_false"
        elif re.search(r"\b(select\s+all|all\s+that\s+apply)\b", statement, re.IGNORECASE):
            q_type = "multiple_select"

        detected = inline_answers if inline_answers else global_keys.get(current_num, [])
        if len(detected) > 1:
            q_type = "multiple_select"

        results.append(
            ParsedQuestion(
                question_number=current_num,
                text=statement,
                question_type=q_type,
                options=options,
                source_page=current_page,
                detected_answers=detected,
                verification_status="needs_review" if detected else "unverified",
            )
        )
        current_num = None
        current_lines = []
        current_options = []
        inline_answers = []

    for page_num, text in pages:
        for raw_line in text.splitlines():
            line = raw_line.strip()
            if not line:
                continue
            if ANSWER_KEY_HEADER_RE.match(line):
                flush()
                in_answer_key = True
                continue
            if in_answer_key:
                continue

            ans_match = INLINE_ANSWER_RE.match(line)
            if ans_match and current_num is not None:
                inline_answers = [
                    lbl for lbl in re.split(r"[,&/\s]+", ans_match.group(1).upper()) if lbl
                ]
                continue

            q_match = QUESTION_START_RE.match(line)
            if q_match:
                flush()
                current_num = int(q_match.group(1))
                current_lines = [q_match.group(2).strip()]
                current_options = []
                current_page = page_num
                inline_answers = []
                continue

            opt_match = OPTION_START_RE.match(line)
            if opt_match and current_num is not None:
                current_options.append(ParsedOption(opt_match.group(1).upper(), opt_match.group(2).strip()))
                continue

            if current_num is not None:
                if current_options:
                    current_options[-1].text = f"{current_options[-1].text} {line}".strip()
                else:
                    current_lines.append(line)

    flush()
    return results
