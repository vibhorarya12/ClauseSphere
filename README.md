<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo/clausesphere-logo-horizontal-transparent-light.png">
  <img src="assets/logo/clausesphere-logo-horizontal-transparent.png" width="420" alt="ClauseSphere">
</picture>

### Intelligent Contract Analysis & Decision Support Platform

![DeepSeek](https://img.shields.io/badge/LLM-DeepSeek-4D6BFE?style=flat-square)
![RAG](https://img.shields.io/badge/Architecture-RAG-blueviolet?style=flat-square)
![Multi Agent](https://img.shields.io/badge/Architecture-Multi--Agent-orange?style=flat-square)
![LangSmith](https://img.shields.io/badge/Observability-LangSmith-1C3C3C?style=flat-square)
![RBAC](https://img.shields.io/badge/Security-RBAC-red?style=flat-square)
![OAuth](https://img.shields.io/badge/Authentication-OAuth2-blue?style=flat-square)

</div>

**ClauseSphere** is an AI-powered contract intelligence platform designed to help organizations understand, analyze, compare, and evaluate complex contractual documents through evidence-backed insights and multi-agent AI workflows.

By combining Retrieval-Augmented Generation (RAG), hybrid information retrieval, specialized AI agents, and controlled output validation, ClauseSphere transforms unstructured legal documents into structured, traceable, and actionable information.

<p align="center">  <a href="https://clause-sphere.vercel.app">Live Application</a> · | <a href="#features">Features </a> · | <a href="#architecture">Architecture</a> | <a href="#getting-started">Getting Started | </a> · <a href="docs/ARCHITECTURE.md">Documentation</a> </p>

---

## Overview

Contracts contain critical business obligations, payment conditions, liability provisions, termination clauses, and other terms that can be difficult to locate and evaluate across multiple documents.

Traditional document review often requires manually navigating lengthy agreements, identifying relevant clauses, and cross-referencing information between documents.

ClauseSphere addresses this challenge through an intelligent document processing and analysis system that combines semantic retrieval with specialized AI reasoning.

The platform enables users to:

- Upload and process contractual documents.
- Retrieve relevant information using natural language queries.
- Analyze contractual provisions through specialized AI workflows.
- Identify potential contractual risks and important obligations.
- Compare provisions across multiple documents.
- Receive findings supported by document-level evidence.
- Manage documents and analysis within organization workspaces.

**ClauseSphere is designed as a decision-support system, not a replacement for qualified legal professionals.**

## Features

### 1. Intelligent Document Processing

A structured ingestion pipeline transforms contractual documents into searchable representations.

- PDF and DOCX document extraction.
- Document cleaning and structural preprocessing.
- Context-aware document chunking.
- Dense and sparse embedding generation.
- Vector storage and retrieval through Qdrant.

### 2. Hybrid Retrieval-Augmented Generation

ClauseSphere uses a hybrid retrieval approach to improve the relevance of contractual information supplied to the language model.

- Dense semantic retrieval.
- Sparse keyword-based retrieval.
- Reciprocal Rank Fusion (RRF) for hybrid result combination.
- Retrieval reranking.
- Context construction for grounded generation.
- Multi-document context retrieval.

### 3. Multi-Agent Contract Intelligence

Specialized AI workflows analyze contractual information rather than relying on a single generic document-chat prompt.

- LangGraph-based orchestration.
- Document understanding and topic identification.
- Specialized contractual analysis agents.
- Supervisor-based workflow coordination.
- Structured agent outputs.
- Evidence verification and validation.

### 4. Evidence-Backed Analysis

Analysis results are designed to remain traceable to the underlying contractual documents.

- Supporting document references.
- Evidence extraction and formatting.
- Evidence validation.
- Verification of generated findings.
- Structured analysis results.

### 5. Contract Comparison

Compare contractual provisions across documents to identify similarities, differences, and potentially significant variations.

- Clause extraction.
- Clause grouping.
- Structured comparison schemas.
- Comparison engine.
- Multi-document comparison workflows.

### 6. AI Guardrails

Guardrails help control how user inputs and retrieved contractual information are processed.

- Input guardrails.
- RAG-specific guardrails.
- Validation of analysis inputs and outputs.
- Controlled AI processing workflows.

### 7. Organization Workspaces

A workspace-oriented application experience for managing contractual information.

- Organization management.
- Organization-based user access.
- Member management.
- Document management.
- Workspace-specific analysis and conversations.
- Authentication and access-control integration.

### 8. Interactive Demo

ClauseSphere also provides a dedicated demo experience to explore selected platform capabilities without requiring the full organization workspace onboarding flow.

---

## Application Preview
## Application Preview

<table>
  <tr>
    <td align="center"><strong>Landing Page</strong></td>
    <td align="center"><strong>Organization Dashboard</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/landing-page.png" alt="Landing Page" width="100%"></td>
    <td><img src="screenshots/organization-dashboard.png" alt="Organization Dashboard" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><strong>Contract Analysis</strong></td>
    <td align="center"><strong>Document Comparison</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/contract-analysis.png" alt="Contract Analysis" width="100%"></td>
    <td><img src="screenshots/document-comparison.png" alt="Document Comparison" width="100%"></td>
  </tr>
</table>

---

## Architecture

ClauseSphere follows a modular full-stack architecture, separating the presentation layer, application APIs, AI processing components, and persistence infrastructure.

### High-Level Architecture

```mermaid
flowchart TB
    USER([User])

    subgraph FRONTEND["Frontend Layer"]
        NEXT["Next.js Application"]
        UI["Dashboard · Demo · Workspace"]
        SERVICES["Hooks & Service Layer"]
    end

    subgraph BACKEND["Backend Layer"]
        API["FastAPI"]
        AUTH["Authentication & Access Control"]
        INGEST["Document Ingestion"]
        RETRIEVE["Hybrid Retrieval"]
        ORCHESTRATOR["AI Orchestration"]
        GUARD["Guardrails & Evidence Validation"]
    end

    subgraph AI["AI Processing"]
        EMBED["BGE-M3 Embeddings"]
        LLM["DeepSeek LLM"]
        AGENTS["Specialized AI Agents"]
    end

    subgraph STORAGE["Persistence Layer"]
        POSTGRES[("PostgreSQL")]
        QDRANT[("Qdrant")]
    end

    USER --> NEXT
    NEXT --> UI
    UI --> SERVICES
    SERVICES --> API

    API --> AUTH
    API --> INGEST
    API --> RETRIEVE

    INGEST --> EMBED
    EMBED --> QDRANT
    INGEST --> POSTGRES

    RETRIEVE --> QDRANT
    RETRIEVE --> ORCHESTRATOR
    ORCHESTRATOR --> AGENTS
    AGENTS --> LLM
    AGENTS --> GUARD

    GUARD --> API
    API --> POSTGRES
    API --> NEXT
```

*Conceptual architecture diagram. Refer to the implementation and dedicated architecture documentation for component-level details.*

### AI Processing Workflow

The contractual intelligence pipeline follows a sequence of document processing, retrieval, orchestration, and validation stages.

```mermaid
flowchart TD
    A["Upload Contract"]
    B["PDF / DOCX Extraction"]
    C["Cleaning & Structural Processing"]
    D["Context-Aware Chunking"]
    E["BGE-M3 Embeddings"]
    F[("Qdrant Vector Store")]
    G["Hybrid Retrieval"]
    H["Reranking & Context Construction"]
    I["LangGraph Orchestration"]
    J["Document Understanding"]
    K["Specialized Analysis Agents"]
    L["Evidence Verification"]
    M["Guardrails & Output Validation"]
    N["Structured Findings"]

    A --> B --> C --> D --> E --> F
    F --> G --> H --> I
    I --> J --> K --> L --> M --> N
```

The workflow separates information extraction and retrieval from specialized contractual reasoning, allowing the system to produce structured findings with supporting evidence.

For more details, see [AI Pipeline Documentation](docs/AI_PIPELINE.md).

---

## Technology Stack

| Category            | Technologies         |
| ------------------- | -------------------- |
| Frontend Framework  | Next.js, React       |
| Frontend Language   | TypeScript           |
| Styling             | Tailwind CSS         |
| Backend Framework   | FastAPI              |
| Backend Language    | Python               |
| AI Orchestration    | LangChain, LangGraph |
| Language Model      | DeepSeek             |
| Embedding Model     | BGE-M3               |
| Vector Database     | Qdrant               |
| Relational Database | PostgreSQL           |
| ORM & Migrations    | SQLAlchemy, Alembic  |
| Authentication      | Clerk, OAuth         |
| AI Observability    | LangSmith            |
| API Documentation   | FastAPI / OpenAPI    |
| Testing             | Pytest               |

---

## Project Structure

The repository is organized as a monorepo containing separate frontend and backend applications.

```text
ClauseSphere/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── demo/
│   │   │   └── sso-callback/
│   │   │
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   └── dashboard/
│   │   │
│   │   ├── hooks/
│   │   │   ├── dashboard/
│   │   │   └── demo/
│   │   │
│   │   ├── services/
│   │   │   ├── api/
│   │   │   ├── auth/
│   │   │   └── demo/
│   │   │
│   │   └── proxy.ts
│   │
│   ├── package.json
│   └── README.md
│
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── agents/
│   │   │   ├── comparison/
│   │   │   ├── ingestion/
│   │   │   ├── llm/
│   │   │   ├── rag/
│   │   │   ├── retrieval/
│   │   │   └── vectorstore/
│   │   │
│   │   ├── api/
│   │   │   └── routes/
│   │   │
│   │   ├── cache/
│   │   ├── core/
│   │   ├── db/
│   │   ├── demo/
│   │   ├── guardrails/
│   │   └── main.py
│   │
│   ├── alembic/
│   ├── sample_documents/
│   ├── tests/
│   ├── requirements.txt
│   ├── requirements_prod.txt
│   └── README.md
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── AI_PIPELINE.md
│   ├── API.md
│   ├── DEPLOYMENT.md
│   └── SECURITY.md
│
├── assets/
│   ├── screenshots/
│   ├── diagrams/
│   └── logo/
│
├── .github/
│
├── .gitignore
├── LICENSE
├── CONTRIBUTING.md
└── README.md
```

### Backend Organization

The backend follows a modular structure that separates AI functionality from API handling and application infrastructure.

| Module           | Responsibility                                         |
| ---------------- | ------------------------------------------------------ |
| `ai/ingestion`   | Document extraction, cleaning, chunking and embeddings |
| `ai/retrieval`   | Retrieval, reranking and context construction          |
| `ai/vectorstore` | Qdrant integration                                     |
| `ai/rag`         | Retrieval-Augmented Generation                         |
| `ai/agents`      | Agent logic and evidence processing                    |
| `ai/comparison`  | Contract clause comparison                             |
| `guardrails`     | Input and RAG safeguards                               |
| `api/routes`     | Application API endpoints                              |
| `db`             | Database models and sessions                           |
| `demo`           | Demo application functionality                         |
| `cache`          | Semantic caching                                       |

### Frontend Organization

The frontend follows a separation-of-concerns approach.

| Directory     | Responsibility                          |
| ------------- | --------------------------------------- |
| `app/`        | Next.js routes and pages                |
| `components/` | Reusable UI components                  |
| `hooks/`      | Application and demo state management   |
| `services/`   | API communication and business services |
| `proxy.ts`    | Application proxy functionality         |

---

## Getting Started

Follow the instructions below to run ClauseSphere locally.

### Prerequisites

Make sure the following tools and services are available:

- Python 3.11+
- Node.js 20+
- npm
- PostgreSQL
- Qdrant
- DeepSeek API credentials
- Clerk application credentials for authentication

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ClauseSphere.git

cd ClauseSphere
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend environment variables according to the application's configuration requirements.

Start the backend:

```bash
uvicorn app.main:app --reload
```

The backend development server will typically be available at:

```text
http://localhost:8000
```

FastAPI interactive API documentation:

```text
http://localhost:8000/docs
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment variables according to the application's authentication and API configuration.

Start the development server:

```bash
npm run dev
```

The frontend will typically be available at:

```text
http://localhost:3000
```

### 4. Database Configuration

ClauseSphere uses PostgreSQL for relational application data and Qdrant for vector-based retrieval.

Before running the application, ensure both services are accessible and that their connection settings match the backend configuration.

Database schema migrations are managed through Alembic.

To apply available migrations:

```bash
alembic upgrade head
```

Run this command from the backend directory with the appropriate environment configured.

---

## Environment Variables

ClauseSphere requires environment configuration for its database, AI services, authentication, and frontend/backend communication.

Create the relevant environment files locally:

```text
backend/.env
frontend/.env.local
```

Refer to the backend configuration module and frontend authentication/API configuration to identify the exact required variable names.

Typical configuration categories include:

| Configuration         | Purpose                           |
| --------------------- | --------------------------------- |
| DeepSeek credentials  | Language model access             |
| PostgreSQL connection | Relational database connectivity  |
| Qdrant configuration  | Vector database connectivity      |
| Clerk credentials     | Authentication integration        |
| Backend API URL       | Frontend-to-backend communication |
| LangSmith credentials | AI tracing and observability      |

**Never commit API keys, database passwords, authentication secrets, or production credentials.**

---

## API Documentation

ClauseSphere exposes application functionality through FastAPI endpoints.

The backend API is organized into modules covering:

- Authentication and user management.
- Organization management.
- Document ingestion and management.
- Contract analysis.
- Conversational document interaction.
- Contract comparison.

When the backend is running, interactive endpoint documentation is available through:

```text
/docs
```

For additional API information, see [API Documentation](docs/API.md).

---

## Engineering Decisions

Several architectural decisions shape the implementation of ClauseSphere.

### Hybrid Retrieval Instead of Semantic Search Alone

Semantic similarity is useful for understanding the meaning of contractual questions, but contractual documents also contain precise terminology, clause references, and specific expressions.

Combining dense and sparse retrieval helps capture both semantic relevance and keyword-based matches.

### Specialized AI Workflows Instead of a Single Generic Agent

Different contractual analysis tasks require different reasoning and evidence extraction approaches.

LangGraph provides an orchestration framework for coordinating document understanding and specialized analysis workflows.

### Evidence Validation for More Traceable Findings

AI-generated contractual findings should not be presented as unquestionable facts.

ClauseSphere incorporates evidence formatting, validation, and verification components to improve traceability between generated findings and source documents.

### Separate Relational and Vector Storage

PostgreSQL and Qdrant serve different responsibilities.

- PostgreSQL manages structured application data.
- Qdrant supports vector-based document retrieval.

This separation allows application persistence and semantic retrieval to evolve independently.

---

## Development & Testing

The backend includes a collection of tests covering document processing, retrieval, AI components, guardrails, authentication, comparison, and application functionality.

To execute the backend test suite:

```bash
cd backend

pytest
```

For more targeted testing:

```bash
pytest tests/test_guardrails.py
```

```bash
pytest tests/test_retriever.py
```

```bash
pytest tests/test_comparison_engine.py
```

Some integration tests require configured external services and credentials.

---

## Roadmap

ClauseSphere is actively evolving.

The following roadmap distinguishes implemented capabilities from future engineering work.

| Area                                               | Status      |
| -------------------------------------------------- | ----------- |
| Document ingestion and extraction                  | Implemented |
| Chunking and embedding generation                  | Implemented |
| Hybrid RAG and retrieval                           | Implemented |
| Multi-agent orchestration                          | Implemented |
| Evidence validation and verification               | Implemented |
| Contract comparison                                | Implemented |
| Organization workspaces                            | Implemented |
| AI guardrails                                      | Implemented |
| Production deployment                              | Live        |
| Further AI evaluation and reliability improvements | Future work |
| Additional analysis capabilities                   | Future work |

The roadmap is not an exhaustive list of every internal development milestone. Future work will be tracked through GitHub Issues and project updates.

---

## Contributing

Contributions, bug reports, suggestions, and improvements are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Add or update relevant tests.
5. Submit a pull request with a clear description.

Example:

```bash
git checkout -b feature/your-feature

git add .

git commit -m "feat: describe your change"

git push origin feature/your-feature
```

Please review [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.

For bugs and feature requests, use the repository's GitHub Issues section.

---

## Security

Security is important, particularly when working with confidential contractual information.

Please avoid submitting security vulnerabilities through public GitHub issues.

Refer to [SECURITY.md](docs/SECURITY.md) for the vulnerability reporting process.

Never include sensitive documents, credentials, access tokens, or confidential organizational information in public issues or pull requests.

---

## License

ClauseSphere is distributed under the MIT License.

See the [LICENSE](LICENSE) file for the complete license terms.

---

## Disclaimer

ClauseSphere is an AI-powered contract intelligence and decision-support platform.

Its outputs may contain inaccuracies, incomplete interpretations, or context-dependent results. AI-generated analysis should be independently reviewed and verified before being relied upon for business or legal decisions.

ClauseSphere does not provide legal advice and does not replace qualified legal professionals.

---

**ClauseSphere**

*Making contractual intelligence more accessible, structured, and evidence-driven.*

Built with a focus on AI engineering, system design, and responsible document intelligence.

