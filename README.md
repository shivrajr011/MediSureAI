# 🏥 MediSure AI (MERN Stack)

> An Agentic, Self-Reflective RAG (SRLM) Healthcare & Insurance Decision Support Platform built on the **MERN** (MongoDB, Express.js, React, Node.js) Stack.

---

## 🌟 Overview

MediSure AI bridges the gap between complex health insurance policies, clinical medical records, patient billing, and drug formularies. This version is a full conversion of the original architecture to the **MERN stack**, maintaining feature-parity, high modularity, and native MongoDB vector & document storage.

### 🧠 Core Capabilities
- **🔐 Role-Based Access Control**: JWT authentication with refresh-token rotation supporting `PATIENT`, `DOCTOR`, and `ADMIN` roles.
- **📄 Document Processing Pipeline**: Upload PDF, DOCX, DOC, and TXT files, automatically extract plain text, apply sliding-window chunking, and index chunks with semantic vectors in MongoDB.
- **🪞 SRLM (Self-Reflective Language Model) Pipeline**:
  - Intent Detection (`POLICY_COVERAGE`, `BILLING_DISPUTE`, `DRUG_INTERACTION`, `GENERAL_MEDICAL`)
  - Hybrid Retrieval (Cosine Vector Similarity + BM25 Keyword Boosting + Insurance Cues)
  - Policy Clause Classification (`EXCLUSION`, `WAITING_PERIOD`, `COPAY`, `SUB_LIMIT`, `INCLUSION`)
  - Multi-Path Reasoning (Generates compliance auditor and clinical advocate perspectives)
  - Contradiction Detection (Direct rule-based check against explicit policy terms)
  - Self-Reflection & Auditing (Validates factual correctness and completeness)
  - Scoring & Rejection (Contradiction penalties, hard-rejecting contradicted paths)
  - Synthesis & Citations (Produces grounded answer with source citations `[Doc: ..., Chunk-...]`)
  - Clinical Guardrails & Disclaimers
- **🤖 Agentic Query**: Intent detection, step planning, tool orchestration, and LLM reasoning.
- **🩺 Doctor Portal**: Profile management, patient search by MRN, medical records CRUD with prescription drugs, and billing creation.
- **👤 Patient Portal**: Unified Health Timeline, clinical records, billing management, mock payment workflow with auto-generated receipts, and patient AI chat.
- **💊 Smart Drug Formulary**: Drug class, clinical indications, tier coverage, and generic substitutes powered by Groq / Ollama.

---

## 🏗️ Architecture

```
                  React 19 + Vite 7 + Tailwind CSS UI
                                  │  REST API (Axios, JWT Bearer)
                                  ▼
               Express.js 4 REST API (Node.js 20+)
                                  │
    ┌────────────────┬────────────┴─────────────┬──────────────────┐
    ▼                ▼                          ▼                  ▼
Auth & Domain    Document Pipeline          SRLM Pipeline      Vector Store
(/auth, /doctor, (Multer → Text Extract →   (Multi-path →      (Cosine match,
 /patient)        Chunking → Embeddings)     Reflect → Score)   MongoDB Chunks)
    │                │                          │                  │
    └────────────────┴────────────┬─────────────┴──────────────────┘
                                  ▼
                         MongoDB (Mongoose)
          [Users, Doctors, Patients, Records, Billing,
           Receipts, Documents, DocumentChunks with Embeddings]
                                  │
                                  ▼
               Hybrid LLM setup: Groq Cloud (Llama 3.3 70B)
               + Ollama Local (Llama 3.2 1B / Nomic Embed)
               + Offline Resilient Heuristic Fallbacks
```

---

## 📁 Repository Layout

```
medisureai-mern/
├── server/                    # Node.js + Express.js + Mongoose Backend
│   ├── src/
│   │   ├── config/            # Database & App configurations
│   │   ├── models/            # Mongoose Schemas (User, Doctor, Patient, etc.)
│   │   ├── middleware/        # JWT auth, Multer upload, error handlers
│   │   ├── controllers/       # Route controllers (auth, doctor, patient, srlm, etc.)
│   │   ├── routes/            # Express routers
│   │   ├── services/
│   │   │   ├── ai/            # SRLM orchestrator, hybrid retrieval, embeddings, LLM
│   │   │   └── document/      # PDF/DOCX extractors and sliding-window chunker
│   │   └── scripts/           # seed.js (initial mock data)
│   ├── .env.example           # Environment variable template
│   ├── package.json           # Server dependencies
│   └── server.js              # Application entry point
├── client/                    # React 19 + Vite 7 + Tailwind CSS Frontend
│   ├── src/
│   │   ├── components/        # ChatInterface, DocumentUpload, Navbar, Timeline, etc.
│   │   ├── pages/             # Doctor & Patient dashboards, auth, SRLM workbench
│   │   ├── context/           # AuthContext, ToastContext, ChatContext
│   │   └── services/          # api.js API client configured for port 5000
│   └── vite.config.js         # Vite configuration with server proxy
├── docker-compose.yml         # Full containerized stack (Mongo, Ollama, Server, Client)
├── package.json               # Root monorepo scripts
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js**: v20+ or v24+
- **MongoDB**: Local MongoDB instance (`mongodb://localhost:27017`) or MongoDB Atlas URI
- *(Optional)* **Ollama**: For local LLM inference (`ollama pull llama3.2:1b nomic-embed-text`)
- *(Optional)* **Groq API Key**: For cloud critique and drug formulary reasoning

---

### 1. Configure Server Environment

In `medisureai-mern/server/`:
```bash
cp .env.example .env
```
Edit `.env` if you have a Groq or OpenAI key:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/medisure_mern
JWT_SECRET=super_secret_medisure_jwt_key_2026_change_in_production
OPENAI_API_KEY=your_groq_api_key_here
```
*(Note: If no API key or Ollama is running, the server gracefully falls back to built-in heuristic reasoning and vector indexing so all workflows remain operational without crashing!)*

---

### 2. Seed Database with Demo Accounts

```bash
cd medisureai-mern/server
npm run seed
```

This generates:
- **Doctor Demo**: `doctor_demo` / `password123` (Dr. Sarah Mitchell, MD)
- **Patient Demo**: `patient_demo` / `password123` (Alex Johnson, MRN: `MRN-AJ789012`)
- **Admin Demo**: `admin_demo` / `password123`
- Pre-indexed sample insurance policy with 4 embedded clause chunks, sample clinical records, and billing statements.

---

### 3. Run Locally

From the `medisureai-mern` root directory:

**Terminal 1 - Start Express Backend:**
```bash
npm run dev:server
# Server runs on: http://localhost:5000
# Healthcheck:    http://localhost:5000/api/health
```

**Terminal 2 - Start React Client:**
```bash
npm run dev:client
# Frontend runs on: http://localhost:5173
```

Or run directly inside each subfolder:
- `cd server && npm run dev`
- `cd client && npm run dev`

---

### 4. Run via Docker Compose

```bash
cd medisureai-mern
docker compose up --build
```
- Client: `http://localhost:5173`
- Server: `http://localhost:5000`
- MongoDB: `mongodb://localhost:27017`

---

## 🔌 API Reference

### Auth (`/auth`)
- `POST /auth/register` — Register a new account (`username`, `password`, `email`, `role`)
- `POST /auth/login` — Login and receive JWT access token + refresh token
- `POST /auth/refresh` — Refresh access token
- `POST /auth/logout` — Invalidate user sessions

### Doctor (`/api/doctor`) *(Role: DOCTOR)*
- `GET /api/doctor/profile` — Get doctor profile
- `POST /api/doctor/profile` — Update doctor profile
- `GET /api/doctor/patients` — List doctor's active patients
- `GET /api/doctor/patients/lookup?mrn=...` — Lookup patient by MRN
- `GET /api/doctor/patients/:userId/records` — Fetch full patient clinical history
- `GET /api/doctor/records` — Fetch all records created by doctor
- `POST /api/doctor/records` — Create a new clinical record with diagnosis, treatment plan, and prescription drugs
- `PUT /api/doctor/records/:id` — Update existing record
- `DELETE /api/doctor/records/:id` — Delete clinical record
- `POST /api/doctor/billing` — Generate billing charge for patient
- `GET /api/doctor/billing` — View billing history

### Patient (`/api/patient`) *(Role: PATIENT)*
- `GET /api/patient/timeline` — Unified chronological Health Timeline (documents, records, billing)
- `GET /api/patient/formulary-search?drug=...` — Search drug information & formulary coverage
- `GET /api/patient/profile` — View patient profile
- `POST /api/patient/profile` — Update patient profile
- `GET /api/patient/records` — View personal medical records
- `GET /api/patient/billing` — View personal billing invoices
- `POST /api/patient/billing/:id/pay` — Pay bill (generates official Receipt)
- `GET /api/patient/billing/:id/receipt` — Retrieve official payment receipt
- `POST /api/patient/chat` — Context-aware AI chat with agentic query loop

### Documents (`/api/documents`)
- `POST /api/documents/upload` — Multipart file upload (PDF/DOCX), automatic text extraction, chunking, and vector embedding
- `GET /api/documents` — List user documents
- `GET /api/documents/completed` — List all processed documents
- `GET /api/documents/:id` — Get document metadata
- `DELETE /api/documents/:id` — Delete document and its chunk vectors
- `DELETE /api/documents/clear` — Clear current user session documents

### SRLM & Agentic AI (`/api/srlm`, `/api/query`, `/api/chat`)
- `POST /api/srlm` — Full self-reflective RAG reasoning pipeline
- `POST /api/srlm/debug` — SRLM pipeline with trace of candidate reasoning paths, reflection critiques, contradiction checks, and score matrix
- `POST /api/query` — Agentic query with intent detection, task plan, tool execution, and grounded answer
- `POST /api/query/debug` — Agentic query with step-by-step audit trace
- `POST /api/chat/ask` — Simplified direct question answering

### Vector Search Admin (`/api/search`)
- `POST /api/search` — Cosine semantic search over chunks
- `POST /api/search/embeddings/generate` — Force re-embed document chunks
- `GET /api/search/index/stats` — Total vector index count
- `DELETE /api/search/index/clear` — Clear vector index

---

## 🧪 Testing

1. **Verify Backend Health:**
   ```bash
   curl http://localhost:5000/api/health
   ```
2. **Test SRLM Reasoning:**
   ```bash
   curl -X POST http://localhost:5000/api/srlm \
     -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \
     -H "Content-Type: application/json" \
     -d '{"query": "Is dental surgery covered under my health policy?"}'
   ```
3. **Test Patient Timeline:**
   ```bash
   curl -X GET http://localhost:5000/api/patient/timeline \
     -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>"
   ```

---

## 📄 License
MIT License.
