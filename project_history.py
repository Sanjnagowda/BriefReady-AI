from scope_engine import detect_scope_changes
import secrets
from datetime import datetime, timezone


def generate_project_id():
    return secrets.token_urlsafe(32)


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def compare_versions(previous, current):
    old = {
        r["id"]: r
        for r in previous.get("requirements", [])
        if r.get("id")
    }

    new = {
        r["id"]: r
        for r in current.get("requirements", [])
        if r.get("id")
    }

    added = []
    removed = []
    modified = []
    unchanged = []

    for rid, item in new.items():
        if rid not in old:
            added.append(item)
            continue

        before = old[rid]

        changes = {}

        for field in (
            "title", "status", "evidence",
            "priority", "category", "review_status"
        ):
            if before.get(field) != item.get(field):
                changes[field] = {
                    "before": before.get(field),
                    "after": item.get(field)
                }

        if changes:
            modified.append({
                "id": rid,
                "title": item.get("title"),
                "changes": changes
            })
        else:
            unchanged.append(item)

    for rid, item in old.items():
        if rid not in new:
            removed.append(item)

    before_score = previous.get(
        "metrics", {}
    ).get("readiness", 0)

    after_score = current.get(
        "metrics", {}
    ).get("readiness", 0)

    return {
        "added": added,
        "removed": removed,
        "modified": modified,
        "unchanged": unchanged,
        "before_score": before_score,
        "after_score": after_score,
        "score_change": after_score - before_score,
        "summary": {
            "added": len(added),
            "removed": len(removed),
            "modified": len(modified),
            "unchanged": len(unchanged)
        }
    }
from firebase_admin import firestore
import hashlib


def token_hash(token):
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def create_project(db, analysis):
    project_id = generate_project_id()
    access_token = generate_project_id()

    ref = db.collection(
        "briefready_projects"
    ).document(project_id)

    now = timestamp()

    batch = db.batch()

    batch.set(ref, {
        "project_id": project_id,
        "access_hash": token_hash(access_token),
        "created_at": now,
        "updated_at": now,
        "latest_version": 1
    })

    batch.set(
        ref.collection("versions").document("1"),
        {
            "version": 1,
            "created_at": now,
            "analysis": analysis
        }
    )

    batch.commit()

    return {
        "project_id": project_id,
        "access_token": access_token,
        "version": 1
    }


def authorized_project(db, project_id, token):
    if not token or not isinstance(token, str):
        raise PermissionError("Access denied")

    ref = db.collection(
        "briefready_projects"
    ).document(project_id)

    snapshot = ref.get()

    if not snapshot.exists:
        raise PermissionError("Access denied")

    project = snapshot.to_dict()

    if not secrets.compare_digest(
        project.get("access_hash", ""),
        token_hash(token)
    ):
        raise PermissionError("Access denied")

    return ref, project


def load_project(db, project_id, token):
    ref, project = authorized_project(
        db, project_id, token
    )

    versions = [
        doc.to_dict()
        for doc in ref.collection("versions").stream()
    ]

    versions.sort(key=lambda v: v["version"])

    return {
        "project_id": project_id,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"],
        "latest_version": project["latest_version"],
        "versions": versions
    }


def save_version(db, project_id, token, analysis, expected_version=None):
    ref, _ = authorized_project(
        db, project_id, token
    )


    transaction = db.transaction()

    @firestore.transactional
    def save(transaction):
        project = ref.get(
            transaction=transaction
        ).to_dict()

        latest = project["latest_version"]

        if expected_version is not None and latest != expected_version:
            raise ValueError("Project version changed. Reopen latest version.")

        previous_ref = ref.collection(
            "versions"
        ).document(str(latest))

        previous = previous_ref.get(
            transaction=transaction
        ).to_dict()

        if previous["analysis"] == analysis:
            return {
                "version": latest,
                "duplicate": True
            }

        version = latest + 1

        comparison = compare_versions(
            previous["analysis"], analysis
        )

        comparison["scope_radar"] = detect_scope_changes(comparison)

        now = timestamp()

        transaction.set(
            ref.collection("versions").document(
                str(version)
            ),
            {
                "version": version,
                "created_at": now,
                "analysis": analysis,
                "comparison": comparison
            }
        )

        transaction.update(ref, {
            "latest_version": version,
            "updated_at": now
        })

        return {
            "version": version,
            "comparison": comparison,
            "duplicate": False
        }

    return save(transaction)