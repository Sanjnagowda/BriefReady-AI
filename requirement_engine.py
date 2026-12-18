def preserve_requirement(current, previous):
    result = dict(current)

    if not previous:
        result["change"] = "New requirement"
        result["review_status"] = "Pending"
        return result

    result["priority"] = previous.get(
        "priority", result.get("priority", "Medium")
    )

    fields = (
        "title", "status", "evidence",
        "priority", "category"
    )

    changed = [
        field for field in fields
        if result.get(field) != previous.get(field)
    ]

    if not changed:
        result["review_status"] = previous.get(
            "review_status", "Pending"
        )
        result["change"] = "Unchanged"
    else:
        result["review_status"] = "Pending"
        result["change"] = "Updated requirement"

    result["changed_fields"] = changed

    if (
        previous.get("status") == "Confirmed"
        and result.get("status") != "Confirmed"
    ):
        result["change"] = "Confirmation needs review"

    if (
        previous.get("status") != "Confirmed"
        and result.get("status") == "Confirmed"
        and result.get("evidence_source", "").startswith(
            "Client answer"
        )
    ):
        result["change"] = "Clarified by client"

    return result
