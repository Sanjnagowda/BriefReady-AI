import re
import secrets


VAGUE_PATTERNS = [
    ("Design expectations", r"\bmodern\b", "Design", "Medium"),
    ("Performance expectations", r"\b(?:very fast|as fast as possible|high performance)\b", "Performance", "High"),
    ("Budget constraints", r"\b(?:budget is flexible|flexible budget|budget is negotiable)\b", "Budget", "High"),
    ("Delivery expectations", r"\b(?:as soon as possible|as early as possible|urgent|asap)\b", "Timeline", "High"),
    ("Scalability expectations", r"\b(?:highly scalable|very scalable)\b", "Performance", "Medium"),
    ("Security expectations", r"\b(?:highly secure|very secure)\b", "Security", "High"),
]


def check_coverage(original, requirements):
    result = list(requirements)

    for title, pattern, category, priority in VAGUE_PATTERNS:
        for match in re.finditer(pattern, original, re.IGNORECASE):
            quote = match.group(0)

            covered = any(
                quote.casefold() in str(
                    r.get("evidence", "")
                ).casefold()
                for r in result
            )

            if covered:
                continue

            result.append({
                "id": "R-" + secrets.token_hex(6),
                "title": title,
                "category": category,
                "status": "Unclear",
                "evidence": quote,
                "evidence_source": "Original client request",
                "explanation": (
                    "Potentially overlooked vague requirement. "
                    "Specific acceptance criteria are needed."
                ),
                "priority": priority,
                "review_status": "Pending",
                "change": "Coverage safeguard"
            })

    return result