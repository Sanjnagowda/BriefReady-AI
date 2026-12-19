def detect_scope_changes(comparison):
    events = []
def detect_scope_changes(comparison):
    events = []

    def add(item, kind, risk, description):
        events.append({
            "id": item.get("id", ""),
            "title": item.get("title", ""),
            "type": kind,
            "risk": risk,
            "description": description
        })

    for item in comparison.get("added", []):
        add(
            item,
            "Potential scope expansion",
            "High" if item.get("priority") == "High" else "Medium",
            "New requirement detected. Verify whether it belongs "
            "to the original scope or is a new client request."
        )

    for item in comparison.get("removed", []):
        add(
            item,
            "Potential scope reduction",
            "High",
            "Previously tracked requirement is absent. "
            "Confirm whether removal was intentional."
        )

    for item in comparison.get("modified", []):
        changes = item.get("changes", {})
        fields = set(changes)

        if fields & {"title", "category"}:
            add(
                item,
                "Possible scope modification",
                "Medium",
                "Requirement definition changed. Review before "
                "accepting the updated scope."
            )

        if fields & {"evidence", "status"}:
            add(
                item,
                "Clarification update",
                "Informational",
                "Evidence or requirement status changed. "
                "This alone does not establish scope creep."
            )

        if "priority" in fields:
            add(
                item,
                "Priority adjustment",
                "Medium",
                "Requirement priority changed. "
                "Review scheduling and resource implications."
            )

        if "review_status" in fields:
            add(
                item,
                "Human review decision",
                "Informational",
                "Requirement approval status changed."
            )

    high = sum(e["risk"] == "High" for e in events)
    medium = sum(e["risk"] == "Medium" for e in events)
    informational = sum(
        e["risk"] == "Informational" for e in events
    )

    return {
        "risk_level": (
            "High" if high else
            "Medium" if medium else
            "Low"
        ),
        "high": high,
        "medium": medium,
        "informational": informational,
        "events": events,
        "readiness_impact": comparison.get("score_change", 0),
        "requires_review": bool(high or medium)
    }