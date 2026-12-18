from flask import Blueprint, request, jsonify
from project_history import load_project, save_version
from approval_engine import (
    review_conflict,
    review_requirement,
    final_approval
)


def create_review_api(db):
    bp = Blueprint("review_api", __name__)

    @bp.route("/api/projects/<project_id>/review",
              methods=["POST"])
    def review(project_id):

        token = request.headers.get(
            "X-Project-Token", ""
        )

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify(error="Invalid request"), 400

        try:
            project = load_project(
                db, project_id, token
            )

            version = project["latest_version"]

            if data.get("version") != version:
                return jsonify(
                    error="Project changed. Reopen latest version."
                ), 409

            latest = next(
                v for v in project["versions"]
                if v["version"] == version
            )

            analysis = latest["analysis"]

            kind = data.get("type")
            item_id = data.get("id")
            decision = data.get("decision")

            if kind == "conflict":
                result = review_conflict(
                    analysis, item_id, decision
                )

            elif kind == "requirement":
                result = review_requirement(
                    analysis, item_id, decision
                )

            elif kind == "final" and decision == "approve":
                result = final_approval(analysis)

            else:
                return jsonify(
                    error="Invalid review type"
                ), 400

            if kind != "final":
                result["final_approved"] = False

            saved = save_version(
                db, project_id, token, result,
                expected_version=version
            )

            result["project"] = {
                "project_id": project_id,
                "access_token": token,
                "version": saved["version"]
            }

            response = jsonify(result)
            response.headers["Cache-Control"] = "no-store"

            return response

        except PermissionError:
            return jsonify(error="Access denied"), 403

        except ValueError as e:
            return jsonify(error=str(e)), 400

        except Exception:
            import traceback
            traceback.print_exc()

            return jsonify(
                error="Unable to save review"
            ), 503

    return bp