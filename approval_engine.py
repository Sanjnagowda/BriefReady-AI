from copy import deepcopy
from readiness_engine import calculate_readiness


def review_conflict(analysis, conflict_id, decision):
    result = deepcopy(analysis)

    if decision not in ("approve", "reject"):
        raise ValueError("Invalid review decision")

    conflict = next(
        (c for c in result.get("conflicts", [])
         if c.get("id") == conflict_id),
        None
    )

    if conflict is None:
        raise ValueError("Conflict not found")

    if decision == "approve":
        if not conflict.get("resolution_verified"):
            raise ValueError(
                "Verified clarification is required"
            )

        if not conflict.get("resolution_evidence"):
            raise ValueError("Resolution evidence missing")

        conflict["status"] = "Resolved"
        conflict["review_status"] = "Approved"
        conflict["change"] = "Resolution approved"

    else:
        conflict["status"] = "Open"
        conflict["review_status"] = "Rejected"
        conflict["change"] = "Resolution rejected"

    return refresh_metrics(result)


def refresh_metrics(result):
    uncertain = sum(
        1 for c in result.get("client_clarifications", [])
        if c.get("uncertain", False)
    )

    metrics = calculate_readiness(
        result.get("requirements", []),
        result.get("conflicts", []),
        uncertain
    )

    result["metrics"] = metrics
    result["approval"] = metrics["approval"]

    return result
def review_requirement(analysis, requirement_id, decision):
    result = deepcopy(analysis)

    if decision not in ("approve", "reject"):
        raise ValueError("Invalid review decision")

    item = next(
        (r for r in result.get("requirements", [])
         if r.get("id") == requirement_id),
        None
    )

    if item is None:
        raise ValueError("Requirement not found")

    if decision == "approve":
        if item.get("status") != "Confirmed":
            raise ValueError(
                "Resolve requirement ambiguity first"
            )

        if not item.get("evidence"):
            raise ValueError("Verified evidence required")

        item["review_status"] = "Approved"

    else:
        item["review_status"] = "Rejected"
        item["status"] = (
            "Unclear" if item.get("evidence")
            else "Missing"
        )

    return refresh_metrics(result)
def final_approval(analysis):
    result = refresh_metrics(deepcopy(analysis))
    metrics = result["metrics"]

    if metrics["blockers"]:
        raise ValueError(
            "Approval blocked: " +
            ", ".join(metrics["blockers"])
        )

    if metrics["unclear"] or metrics["missing"]:
        raise ValueError(
            "Resolve all unclear and missing requirements first"
        )

    if result.get("questions"):
        raise ValueError(
            "Outstanding clarification questions remain"
        )

    pending = [
        r for r in result.get("requirements", [])
        if r.get("review_status") != "Approved"
    ]

    if pending:
        raise ValueError(
            f"{len(pending)} requirements still need human approval"
        )

    result["approval"] = "Approved"
    result["metrics"]["approval"] = "Approved"
    result["final_approved"] = True

    return result