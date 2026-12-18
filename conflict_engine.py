import secrets


def track_conflicts(current, previous, clarifications):
    results = []
    matched_ids = set()

    for item in current:
        conflict = dict(item)

        old = next(
            (p for p in previous
             if p.get("title", "").casefold()
             == conflict.get("title", "").casefold()),
            None
        )

        conflict["id"] = (
            old.get("id") if old else None
        ) or "C-" + secrets.token_hex(6)

        conflict["status"] = "Open"
        conflict["change"] = "Existing" if old else "New"

        matched_ids.add(conflict["id"])
        results.append(conflict)

    for old in previous:
        cid = old.get("id")

        if cid and cid in matched_ids:
            continue

        if any(
            c.get("title", "").casefold()
            == old.get("title", "").casefold()
            for c in results
        ):
            continue

        conflict = dict(old)
        conflict["id"] = cid or "C-" + secrets.token_hex(6)
        conflict["status"] = "Open"
        conflict["change"] = "Needs review"
        results.append(conflict)

    return results


def verify_resolution(quote, clarifications):
    if not isinstance(quote, str) or not quote.strip():
        return False

    return any(
        not item.get("uncertain", True)
        and quote in item.get("answer", "")
        for item in clarifications
    )
def apply_resolutions(conflicts, proposals, clarifications):
    for conflict in conflicts:
        for proposal in proposals:
            if proposal.get("conflict_id") != conflict.get("id"):
                continue

            quote = proposal.get("resolution_evidence", "")
            explanation = proposal.get("explanation", "")

            if verify_resolution(quote, clarifications):
                conflict["resolution_evidence"] = quote
                conflict["resolution_explanation"] = explanation
                conflict["resolution_verified"] = True
                conflict["change"] = "Resolution proposed"
                break

    return conflicts