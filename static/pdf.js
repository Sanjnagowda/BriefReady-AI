(() => {
    const exportBtn = document.getElementById("exportPdfBtn");

    exportBtn.addEventListener("click", () => {

        if (typeof analysis === "undefined" || !analysis) {
            alert("Please analyze a project request first.");
            return;
        }

        if (!window.jspdf) {
            alert("PDF library could not be loaded.");
            return;
        }

        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            const pageWidth = 210;
            const margin = 16;
            const width = pageWidth - margin * 2;

            let y = 20;

            function clean(value) {
                return String(value ?? "")
                    .replace(/[–—]/g, "-")
                    .replace(/[‘’]/g, "'")
                    .replace(/[“”]/g, '"');
            }

            function space(height) {
                if (y + height > 275) {
                    doc.addPage();
                    y = 20;
                }
            }

            function paragraph(value, size = 10) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(size);
                doc.setTextColor(45, 55, 72);

                const lines = doc.splitTextToSize(
                    clean(value), width
                );

                lines.forEach(line => {
                    space(6);
                    doc.text(line, margin, y);
                    y += 5;
                });

                y += 3;
            }

            function heading(value) {
                space(20);

                doc.setFillColor(235, 242, 255);
                doc.rect(margin, y - 5, width, 10, "F");

                doc.setFont("helvetica", "bold");
                doc.setFontSize(13);
                doc.setTextColor(30, 64, 175);

                doc.text(value, margin + 3, y + 1);

                y += 13;
            }

            // Report header

            doc.setFillColor(15, 23, 42);
            doc.rect(0, 0, 210, 43, "F");

            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(25);

            doc.text("BriefReady AI", margin, 19);

            doc.setFontSize(11);
            doc.setFont("helvetica", "normal");

            doc.text(
                "Project Requirement Intelligence Report",
                margin, 28
            );

            doc.text("Prepared by Team LUMORA", margin, 35);

            y = 54;

            paragraph(
                "Generated: " + new Date().toLocaleString()
            );

            // Original request

            heading("01. Original Client Request");

            paragraph(
                analysis.original_request ||
                document.getElementById("request").value
            );

            // Readiness score

            heading("02. Brief Readiness Index");

            const metrics = analysis.metrics;

            space(20);

            doc.setFontSize(28);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(37, 99, 235);

            doc.text(
                metrics.readiness + "%",
                margin, y + 5
            );

            y += 16;

            paragraph("Confirmed: " + metrics.confirmed);
            paragraph("Unclear: " + metrics.unclear);
            paragraph("Missing: " + metrics.missing);
            paragraph("Conflicts: " + metrics.conflicts);

            paragraph("Approval status: " + analysis.approval);

            const comparisonText =
                document.querySelector(".readiness")?.innerText
                .split("\n")
                .find(line => line.includes("Before:"));

            if (comparisonText) {
                paragraph(comparisonText);
            }

            // Requirement DNA

            heading("03. Requirement DNA");

            (analysis.requirements || []).forEach(r => {

                space(25);

                paragraph(
                    r.id + " - " + r.title, 12
                );

                paragraph("Status: " + r.status);
                paragraph("Category: " + r.category);
                paragraph("Priority: " + r.priority);

                paragraph(
                    "Evidence: " +
                    (r.evidence || "No verified evidence")
                );

                if (r.evidence_source) {
                    paragraph("Source: " + r.evidence_source);
                }

                paragraph(r.explanation || "");

                y += 3;
            });

            // Conflict Radar

            heading("04. Smart Conflict Radar");

            const conflicts = analysis.conflicts || [];

            if (!conflicts.length) {
                paragraph("No potential conflicts detected by AI.");
            }

            conflicts.forEach((c, i) => {

                paragraph((i + 1) + ". " + c.title, 12);

                paragraph("Severity: " + c.severity);
                paragraph(c.description);

                (c.evidence || []).forEach(quote => {
                    paragraph("Evidence: " + quote);
                });

                if (c.evidence_verified === false) {
                    paragraph(
                        "Evidence incomplete - human review required."
                    );
                }
            });

            // Client clarifications

            heading("05. Client Clarifications");

            const clientAnswers =
                document.getElementById("bridgeAnswers");

            paragraph(
                clientAnswers?.innerText.trim() ||
                "No client clarifications received."
            );

            // Questions

            heading("06. Clarification Questions");

            const questions = analysis.questions || [];

            if (!questions.length) {
                paragraph("No further questions generated.");
            }

            questions.forEach((q, i) => {

                paragraph(
                    (i + 1) + ". [" +
                    q.priority + "] " + q.question
                );
            });

            // Project brief

            heading("07. Project Brief");

            paragraph(
                document.getElementById("briefOutput").value ||
                "Project brief unavailable."
            );

            // Deliverables

            heading("08. Deliverables Checklist");

            const checks = document.querySelectorAll(
                "#checklist input[type='checkbox']"
            );

            (analysis.deliverables || []).forEach((d, i) => {

                paragraph(
                    (checks[i]?.checked ? "[X] " : "[ ] ") +
                    d.title
                );

                paragraph("Status: " + d.status);

                if (d.evidence) {
                    paragraph("Evidence: " + d.evidence);
                }
            });

            // Approval Gate

            heading("09. Approval Gate");

            paragraph("Current status: " + analysis.approval);

            paragraph(
                "Unresolved requirements and conflicts must be " +
                "reviewed before final project approval."
            );

            paragraph(
                "This AI-generated report requires human review. " +
                "It is not a signed client approval."
            );

            // Page footer

            const totalPages = doc.getNumberOfPages();

            for (let i = 1; i <= totalPages; i++) {

                doc.setPage(i);

                doc.setDrawColor(200, 210, 225);
                doc.line(16, 282, 194, 282);

                doc.setFontSize(9);
                doc.setTextColor(100, 116, 139);

                doc.text(
                    "BriefReady AI | Team LUMORA",
                    16, 288
                );

                doc.text(
                    "Page " + i + " of " + totalPages,
                    194, 288,
                    { align: "right" }
                );
            }

            doc.save("BriefReady-AI-Project-Report.pdf");

        } catch (error) {
            console.error(error);
            alert("PDF export failed: " + error.message);
        }
    });
})();