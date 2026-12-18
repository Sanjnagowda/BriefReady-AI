import secrets


def normalize(value):
    return " ".join(str(value or "").casefold().split())


def evidence_set(item):
    return {
        normalize(q)
        for q in item.get("evidence", [])
        if isinstance(q, str) and q.strip()
    }


def track_conflicts(current, previous, clarifications):
    results = []
    matched_ids = set()

    for item in current:
        conflict = dict(item)

        old = next(
            (
                p for p in previous
                if p.get("id") not in matched_ids
                and (
                    normalize(p.get("title"))
                    == normalize(conflict.get("title"))
                    or (
                        len(evidence_set(p)) >= 2
                        and evidence_set(p)
                        == evidence_set(conflict)
                    )
                )
            ),
            None
        )

        conflict["id"] = (
            old.get("id") if old else None
        ) or "C-" + secrets.token_hex(6)

        conflict["status"] = "Open"
        conflict["change"] = "Existing" if old else "New"

        if old and old.get("status") == "Resolved":
            new_evidence = (
                evidence_set(conflict) - evidence_set(old)
            )

            if not new_evidence:
                conflict = dict(old)
                conflict["change"] = "Resolution preserved"
            else:
                conflict["change"] = "New evidence - review required"
                conflict["review_status"] = "Pending"

        if old and old.get("status") == "Open" and evidence_set(conflict) == evidence_set(old):
            for field in ("resolution_evidence", "resolution_explanation", "resolution_verified", "review_status"):
                if field in old:
                    conflict[field] = old[field]

        matched_ids.add(conflict["id"])
        results.append(conflict)

    for old in previous:
        cid = old.get("id")

        if cid and cid in matched_ids:
            continue

        conflict = dict(old)
        conflict["id"] = cid or "C-" + secrets.token_hex(6)

        if old.get("status") == "Resolved":
            conflict["change"] = "Resolution preserved"
        else:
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

        if conflict.get("status") == "Resolved":
            continue

        for proposal in proposals:
            if proposal.get("conflict_id") != conflict.get("id"):
                continue

            quote = proposal.get("resolution_evidence", "")
            if isinstance(quote, str):
                quote = quote.strip().strip(chr(34)).strip()
            explanation = proposal.get("explanation", "")

            if verify_resolution(quote, clarifications):
                conflict["resolution_evidence"] = quote
                conflict["resolution_explanation"] = explanation
                conflict["resolution_verified"] = True
                conflict["change"] = "Resolution proposed"
                conflict["review_status"] = "Pending"
                break

    return conflicts