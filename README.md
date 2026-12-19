# BriefReady AI 2.0

**Build with clarity.**

Evidence-backed project requirement intelligence.

Developed by **Team LUMORA | Round 3 Final Release**

## Live Demo

https://briefready-ai-2-s9a3.onrender.com

Note: The free Render instance may take 50 seconds or more to wake up.

## Problem Statement

Unstructured client requests often contain vague requirements, missing information and conflicting expectations. These issues lead to misunderstandings, scope creep and project delays.

## Our Solution

BriefReady AI transforms unstructured client requests into structured, evidence-backed project briefs through intelligent analysis, client clarification, version tracking and human approval.

## Key Features

- AI-powered requirement extraction
- Confirmed, Unclear and Missing classifications
- Requirement DNA with exact source evidence
- Weighted Brief Readiness Index
- Explainable readiness scoring
- Smart Conflict Radar
- Interactive Client Bridge
- Multiple clarification rounds
- Persistent project history
- Requirement version comparison
- Intelligent Scope Change Radar
- Human review and approval workflow
- Final project approval gate
- Editable project brief
- Deliverables checklist
- PDF report export

## Round 3: Three Committed Improvements

### 1. Intelligent Conflict Resolution and Reliable Readiness Scoring

- Evidence-based conflict resolution proposals
- Human approval before marking conflicts resolved
- Deterministic weighted readiness calculation
- Stable requirement identifiers
- Preservation of previously verified requirements
- Explainable scores and recommended actions

### 2. Persistent Project History and Requirement Version Tracking

- Firebase Firestore persistence
- Private project access links
- Historical project snapshots
- Readiness evolution graph
- Added, modified and removed requirement tracking
- Scope Change Radar for identifying potential scope changes

### 3. Interactive Requirement Review and Approval Workflow

- Individual requirement approval and rejection
- Conflict resolution approval
- Additional client clarification rounds
- Approval blocking for unresolved requirements
- Final human-approved project brief

## Technical Architecture

Client Request
    |
    v
HTML / CSS / JavaScript Frontend
    |
    v
Python Flask REST API
    |
    +-- OpenRouter AI Analysis
    +-- Evidence Verification Engine
    +-- Readiness Scoring Engine
    +-- Conflict Resolution Engine
    +-- Requirement Tracking Engine
    +-- Approval Engine
    +-- Firebase Firestore
    |
    v
Structured Brief and PDF Report

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| AI Integration | OpenRouter |
| Database | Firebase Firestore |
| PDF Generation | jsPDF |
| Deployment | Render |
| Version Control | GitHub |

## Local Installation

Prerequisites: Python 3.12, Git, an OpenRouter API key and a Firebase project with Firestore enabled.

```bash
git clone https://github.com/Sanjnagowda/BriefReady-AI.git
cd BriefReady-AI
python -m venv venv
```

Activate the environment on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file in the project root:

```env
OPENROUTER_API_KEY=your_api_key
OPENROUTER_MODEL=nvidia/nemotron-3.5-lightning:free
GOOGLE_APPLICATION_CREDENTIALS=path_to_firebase_service_account.json
```

Keep API keys and Firebase credentials private. Never commit them to GitHub.

Start the application:

```bash
python -m flask --app app run --port 5003
```

Open http://127.0.0.1:5003 in your browser.

## How to Use

1. Paste a client project request.
2. Analyze the requirements.
3. Review evidence, readiness and potential conflicts.
4. Generate a Client Bridge questionnaire.
5. Submit client clarifications.
6. Review updated requirements and conflict resolutions.
7. Compare saved project versions.
8. Approve verified requirements.
9. Complete final approval when all blockers are cleared.
10. Export the project report.

## Testing and Validation

| Test Scenario | Observed Result |
|---|---|
| Requirement analysis | Structured results generated |
| Client questionnaire | Clarifications submitted successfully |
| Conflict detection | Potential timeline conflict identified |
| Conflict resolution | Verified clarification and human approval demonstrated |
| Project persistence | Multiple versions saved |
| Private project reopening | Successfully tested locally |
| Scope change tracking | Version changes displayed |
| Final approval blocking | Unresolved requirements prevented approval |
| Complete project approval | Successfully demonstrated locally |
| PDF export | Report generated successfully |
| Live deployment | Round 3 application deployed on Render |

## Limitations

- AI extraction can vary between requests.
- Readiness scoring is deterministic for the same extracted requirements.
- Client clarification does not guarantee an immediate readiness increase.
- Human review remains necessary.
- Free AI services may experience rate limits or temporary failures.
- Private project links must be kept confidential.
- Free hosting may introduce cold-start delays.

## Future Roadmap

- Acceptance criteria generation
- Collaborative team workspaces
- Role-based access control
- Advanced semantic requirement matching
- Automated regression testing
- Jira and GitHub Issues integration
- Multilingual client questionnaires

## Team LUMORA

- Sanjana H K
- Chethan S
- Manasa J R

## AI Assistance Disclosure

Generative AI tools, including ChatGPT, assisted with implementation, debugging, interface development and documentation. The team integrated, tested and deployed the application.

---

**BriefReady AI 2.0 — From unstructured requests to evidence-backed project decisions.**
