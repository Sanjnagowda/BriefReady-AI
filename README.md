# BriefReady AI

### Build with clarity.
**Developed by Team LUMORA**

## Live Demo

https://briefready-ai-2-s9a3.onrender.com

## Problem Statement

Unstructured client requests often contain vague requirements, conflicting deadlines and missing information. These issues lead to misunderstandings, development delays and unnecessary rework.

## Our Solution

BriefReady AI is an AI-powered requirement intelligence platform that transforms unstructured client requests into structured, evidence-backed project briefs.

## Key Features

- **Requirement DNA:** Extracts requirements with supporting evidence and classifies them as Confirmed, Unclear or Missing.
- **Smart Conflict Radar:** Identifies potentially contradictory requirements and deadlines.
- **Brief Readiness Index:** Measures requirement clarity and project readiness.
- **One-Click Client Bridge:** Generates a shareable questionnaire for client clarification.
- **Real-Time Synchronization:** Receives client responses through Firebase.
- **Automatic Re-analysis:** Incorporates client responses and recalculates readiness.
- **Approval Gate:** Flags unresolved issues requiring review.
- **Brief Studio:** Generates an editable project brief and deliverables checklist.
- **PDF Export:** Downloads a structured requirement intelligence report.

## Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Python, Flask
- AI Integration: OpenRouter API
- Database: Firebase Firestore
- PDF Generation: jsPDF
- Deployment: Render
- Version Control: GitHub

## How It Works

1. Paste the original client request.
2. Analyze the requirements using AI.
3. Review extracted requirements and conflicts.
4. Generate a client clarification link.
5. Share the questionnaire with the client.
6. Receive responses and automatically re-analyze.
7. Review the updated project brief.
8. Export the report as a PDF.

## Run Locally

Clone this repository and install dependencies:

    pip install -r requirements.txt

Configure the following environment variables:

- OPENROUTER_API_KEY
- GOOGLE_APPLICATION_CREDENTIALS

A configured Firebase Firestore project and valid credentials are required.

Start the application:

    python app.py

Open http://127.0.0.1:5000

Never commit API keys or Firebase service account credentials.

## Innovation

Unlike traditional requirement extraction tools, BriefReady AI creates a collaborative clarification workflow between clients and developers, preserving evidence and highlighting unresolved decisions.

## Team LUMORA

- Sanjana H K
- Manasa J R
- Chethan S

East Point College of Engineering and Technology,
Bengaluru, India.

## Current Limitations

- AI-generated classifications require human verification.
- Readiness scores may vary between analyses.
- Some clarified conflicts may still require manual review.
- Free hosting and AI services may have usage limits.

## Acknowledgements

This hackathon prototype was developed with significant AI-assisted coding and debugging support.

Third-party technologies include Flask, Firebase, OpenRouter and jsPDF (MIT license).

---

**BriefReady AI — From unstructured requests to evidence-backed project decisions.**
