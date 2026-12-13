"use strict";

document.addEventListener("DOMContentLoaded", async () => {

    const bridgeId =
        document.body.dataset.bridgeId ||
        location.pathname.split("/").filter(Boolean).pop();

    const form = document.getElementById("clientForm");
    const container = document.getElementById("clientQuestions");
    const progressText = document.getElementById("progressText");
    const progressFill = document.getElementById("progressFill");
    const submitBtn = document.getElementById("submitAnswers");
    const status = document.getElementById("clientStatus");

    const fields = [];

    submitBtn.disabled = true;

    function updateProgress() {

        const answered = fields.filter(
            field => field.value.trim()
        ).length;

        const total = fields.length;

        progressText.textContent =
            `${answered} of ${total} questions answered`;

        progressFill.style.width =
            (total ? answered / total * 100 : 0) + "%";

        submitBtn.disabled =
            total === 0 || answered !== total;
    }

    function completed() {

        container.replaceChildren();

        progressText.textContent =
            "All clarifications submitted";

        progressFill.style.width = "100%";

        submitBtn.disabled = true;
        submitBtn.textContent = "Submitted";

        status.textContent =
            "Thank you! Your responses have been submitted successfully.";

        status.style.color = "#4ade80";
    }

    try {

        const response = await fetch(
            `/api/client/${encodeURIComponent(bridgeId)}`,
            { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to load questions."
            );
        }

        if (data.status === "Completed") {
            completed();
            return;
        }

        container.replaceChildren();

        const questions = Array.isArray(data.questions)
            ? data.questions
            : [];

        if (!questions.length) {
            throw new Error("No questions available.");
        }

        questions.forEach((item, index) => {

            const card = document.createElement("div");

            card.className = "result-card";

            card.style.cssText =
                "padding:20px;margin:16px 0;" +
                "border:1px solid #334155;" +
                "border-radius:12px;background:#111c30;";

            const heading = document.createElement("h3");

            heading.textContent =
                `${index + 1}. ${item.question}`;

            const priority = document.createElement("p");

            priority.textContent =
                "Priority: " + item.priority;

            const answer = document.createElement("textarea");

            answer.placeholder = "Enter your answer here...";
            answer.rows = 4;
            answer.maxLength = 2000;

            answer.style.cssText =
                "width:100%;padding:12px;margin:12px 0;" +
                "background:#080f20;color:#ffffff;" +
                "border:1px solid #334155;border-radius:8px;";

            const label = document.createElement("label");

            const unsure = document.createElement("input");

            unsure.type = "checkbox";

            label.append(
                unsure,
                document.createTextNode(
                    " Not sure - suggest the best option"
                )
            );

            unsure.addEventListener("change", () => {

                if (unsure.checked) {

                    answer.value =
                        "Not sure \u2014 suggest the best option";

                    answer.readOnly = true;

                } else {

                    answer.value = "";
                    answer.readOnly = false;
                }

                updateProgress();
            });

            answer.addEventListener(
                "input",
                updateProgress
            );

            fields.push(answer);

            card.append(
                heading,
                priority,
                answer,
                label
            );

            container.appendChild(card);
        });

        updateProgress();

    } catch (error) {

        progressText.textContent =
            "Unable to load questions.";

        status.textContent = error.message;
        status.style.color = "#f87171";

        return;
    }

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const answers = fields.map(
            field => field.value.trim()
        );

        if (answers.some(answer => !answer)) {

            status.textContent =
                "Please answer every question.";

            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";

        status.textContent =
            "Saving your clarifications...";

        try {

            const response = await fetch(
                `/api/client/${encodeURIComponent(bridgeId)}/submit`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ answers })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Submission failed."
                );
            }

            completed();

        } catch (error) {

            status.textContent = error.message;
            status.style.color = "#f87171";

            submitBtn.textContent =
                "Submit Clarifications";

            updateProgress();
        }
    });
});