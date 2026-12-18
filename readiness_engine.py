WEIGHTS = {"High": 3, "Medium": 2, "Low": 1}


def calculate_readiness(requirements, conflicts=None,
                        uncertain_answers=0):
    conflicts = conflicts or []

    confirmed = unclear = missing = critical_gaps = 0
    earned_weight = total_weight = 0

    for item in requirements:
        priority = item.get("priority", "Medium")
        weight = WEIGHTS.get(priority, 2)
        status = item.get("status", "Missing")
        evidence = item.get("evidence", "")

        total_weight += weight

        if status == "Confirmed" and evidence:
            confirmed += 1
            earned_weight += weight
        elif status == "Unclear" and evidence:
            unclear += 1
        else:
            missing += 1

        if priority == "High":
            if status != "Confirmed" or not evidence:
                critical_gaps += 1

    open_conflicts = [
        c for c in conflicts
        if c.get("status", "Open") != "Resolved"
    ]

    readiness = (
        earned_weight * 100 // total_weight
        if total_weight else 0
    )

    blockers = []

    if not requirements:
        blockers.append("No requirements available")
    if critical_gaps:
        blockers.append("Critical requirements unresolved")
    if open_conflicts:
        blockers.append("Unresolved conflicts")
    if uncertain_answers:
        blockers.append("Uncertain client answers")

    if blockers or unclear or missing:
        readiness = min(readiness, 99)

    return {
        "readiness": readiness,
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "conflicts": len(open_conflicts),
        "resolved_conflicts": len(conflicts) - len(open_conflicts),
        "critical_gaps": critical_gaps,
        "uncertain_answers": uncertain_answers,
        "earned_weight": earned_weight,
        "total_weight": total_weight,
        "blockers": blockers,
        "approval": (
            "Review required"
            if blockers or unclear or missing
            else "Ready for human review"
        )
    }