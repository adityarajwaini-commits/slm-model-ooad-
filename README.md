# Scholar AI: 100% Local RAG-Powered Textbook Assistant

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python: 3.12](https://img.shields.io/badge/Python-3.12-blue.svg)](https://www.python.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](https://www.docker.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Offline%20Inference-black.svg)](https://ollama.ai/)
[![Vite + React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB.svg)](https://vitejs.dev/)

**Scholar AI** is an offline, privacy-first conversational textbook assistant designed specifically for engineering curricula. Built to assist computer science students studying **Object-Oriented Modeling and Design with UML**, Scholar AI grounds every answer directly in course textbook content using **Retrieval-Augmented Generation (RAG)**—completely eliminating external cloud dependencies, paid API tokens, and subscription gates.
<img width="1917" height="913" alt="image" src="https://github.com/user-attachments/assets/7f531d36-a6f8-43d2-8814-912e25c5c52a" />
<img width="1917" height="918" alt="image" src="https://github.com/user-attachments/assets/a24ee1fb-1f53-402b-bed2-0d6b9fd198d3" />


---

## 📸 System Interface Preview

| Screen | Description |
| :--- | :--- |
| **Welcome Screen** | Minimalist aesthetic, Plus Jakarta Sans typography, UML-tailored prompt starters |
| **Grounded QA & Citations** | Synthesized answers with exact page citations (`[Page 163]`, `[Page 428]`) |
| **Source Inspector** | Interactive drawer displaying verified book page numbers and verbatim excerpts |
| **Hallucination Prevention** | Immediate honest refusal on out-of-domain questions with zero fabricated facts |

*(High-resolution screenshots available in [`docs/screenshots/`](docs/screenshots/))*

---

## 🏛️ System Architecture

Scholar AI implements a decoupled, five-tier local architecture running entirely on the host machine:

```
[ User Browser ]  <--->  [ Vite Dev Reverse Proxy (:5173) ]
                                   │
                     ┌─────────────┴─────────────┐
                     ▼                           ▼
         [ n8n Workflow (:5678) ]      [ Direct Health Probes ]
                     │                 (:5006, :8000, :11434)
                     ▼
         [ Python Query Server (:5006) ]
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
[ ChromaDB Vector Store ]  [ Ollama LLM Engine ]
  - nomic-embed-text         - nomic-embed-text (Embeddings)
  - 1,501 Chunks             - qwen2.5:3b (Answer Synthesis)
  - Cosine Distance          - GPU Accelerated (RTX 3050)
```

### Data Pipeline & RAG Workflow

```
1. Textbook Ingestion (PyMuPDF)
   Textbook PDF (501 pages) 
     ──> Header/Footer Stripping 
     ──> Sentence Boundary Chunking (<=1000 chars, 150-char overlap)
     ──> 1,501 Chunks Generated
     ──> nomic-embed-text (768-dim embeddings)
     ──> Stored in ChromaDB collection 'scholar_textbook_oomd'

2. Query Execution
   Student Query 
     ──> Webhook Endpoint (:5678)
     ──> Query Vectorization (nomic-embed-text)
     ──> Cosine Similarity Search (Top-K = 5)
     ──> Augmented Context Construction with Strict System Grounding Prompt
     ──> Local SLM Inference (qwen2.5:3b)
     ──> Structured JSON Response with Verified Book Page Citations
```

> **Important Conceptual Note:** Scholar AI does **not** perform model fine-tuning or model weight modifications. The underlying weights of `qwen2.5:3b` remain frozen. All domain adaptation is achieved via **Retrieval-Augmented Generation (RAG)**, dynamically feeding retrieved textbook sections into the model's context window at inference time.

---

## 🛠️ Technology Stack

| Layer | Component | Specification / Purpose |
| :--- | :--- | :--- |
| **Large Language Model** | `qwen2.5:3b` (Q4_K_M) | 3.09B parameter Small Language Model, 32k context, optimized for factual reasoning |
| **Embedding Model** | `nomic-embed-text:latest` | 137M parameter transformer, 768-dimensional embeddings, 2048 token context |
| **Inference Runtime** | Ollama (Windows native) | Local GPU execution via CUDA on NVIDIA RTX 3050 Laptop (4GB VRAM) |
| **Vector Database** | ChromaDB v0.6.3 (Docker) | Persistent vector store running in isolated container |
| **Workflow Orchestrator** | n8n v1.80.0 (Docker) | Visual pipeline management, webhook intake, JSON formatting |
| **Backend Query Engine** | Python 3.12 + PyMuPDF | Custom sentence-boundary chunker and HTTP REST query server |
| **Frontend Framework** | React 19 + Vite 8 | Fast single-page application with responsive desktop layout |
| **Styling & Animation** | Tailwind CSS v4 + Framer Motion | Minimalist off-white/navy aesthetic, smooth micro-interactions |

---

## 📊 Measured Benchmark Results

Testing was conducted using questions from different chapters of the textbook plus out-of-domain control queries. All requests were processed live through the full n8n $\rightarrow$ Query Server $\rightarrow$ ChromaDB $\rightarrow$ Ollama pipeline:

| ID | Topic / Question | Latency | Status | Verified Page Citations | Retrieval Verification |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **Q1** | **Class Modeling:** Association class definition | 11.88s | **PASS** | `p.427`, `p.33`, `p.312` | Grounded in Chapter 3 & 4 |
| **Q2** | **State Modeling:** State generalization | 6.11s | **PASS** | `p.123`, `p.125`, `p.105` | Grounded in Chapter 6 |
| **Q3** | **Interaction Modeling:** Include vs Extend relationships | 6.49s | **PASS** | `p.151`, `p.148`, `p.149` | Grounded in Chapter 8 |
| **Q4** | **Domain Analysis:** Stages of domain analysis | 5.88s | **PASS** | `p.181`, `p.182`, `p.234` | Grounded in Chapter 11 |
| **Q5** | **Advanced Modeling:** Purpose of OCL | 5.57s | **PASS** | `p.434`, `p.77`, `p.429` | Grounded in Chapter 19 |
| **Q6** | **Out-of-Scope Control:** Shor's quantum algorithm | 4.87s | **PASS** | *Refusal triggered* | *"I could not find this in the textbook."* |

### Summary Metrics
- **Citation Accuracy:** **100%** across tested textbook queries.
- **Hallucination Rate:** **0%** (out-of-scope question correctly declined).
- **Average Response Latency:** **6.8 seconds** (cold-start embedding: ~210ms, vector search: ~25ms, generation: ~6.5s at ~74 tokens/sec).
- **Database Scale:** **1,501 chunks** covering **501 PDF pages** (1,215,627 stored characters).

---

## 🚀 Quickstart & One-Click Launch

### Prerequisites
1. Windows 10/11 with Docker Desktop installed and running.
2. NVIDIA GPU with updated drivers (recommended) or modern multi-core CPU.
3. Ollama installed with models pulled:
   ```powershell
   ollama pull qwen2.5:3b
   ollama pull nomic-embed-text
   ```

### One-Click Launch
Double-click the root launcher script:
```cmd
Start-Scholar-AI.bat
```
This script will:
1. Verify and start Docker containers (`scholar-chromadb` and `scholar-n8n`).
2. Verify Ollama background runtime.
3. Start the RAG Query Server on port `5006`.
4. Start the Vite React frontend on port `5173`.
5. Automatically open `http://localhost:5173` in your default browser.

### Clean Shutdown
Double-click:
```cmd
Stop-Scholar-AI.bat
```

---

## 📁 Repository Structure

```
slm-project/
├── Start-Scholar-AI.bat            # One-click system launcher
├── Stop-Scholar-AI.bat             # Clean shutdown script
├── README.md                       # Comprehensive project documentation
├── DEMO_GUIDE.md                   # Step-by-step presentation demonstration guide
├── VIVA_QUESTIONS.md               # 15 defense questions and technical answers
├── docker/
│   ├── docker-compose.yml          # ChromaDB & n8n container definitions
│   └── .env                        # Local port and configuration bindings
├── data/
│   ├── textbook.pdf                # Reference textbook (OOMD with UML)
│   ├── final_benchmark_results.json# 6-question benchmark test logs
│   └── ingest_checkpoint.json      # Ingestion progress and offset metadata
├── docs/
│   └── screenshots/                # High-resolution UI captures
├── src/
│   ├── ingest_engine.py            # Sentence-boundary text extractor and embedder
│   ├── query_engine.py             # Vector search, context builder & SLM prompt
│   └── query_server.py             # HTTP REST API server on port 5006
├── workflows/
│   ├── textbook-ingestion.json     # n8n ingestion pipeline definition
│   └── textbook-query.json         # n8n query & webhook intake workflow
└── frontend/
    ├── index.html                  # HTML5 entry with Google Fonts
    ├── vite.config.js              # Dev server with anti-CORS reverse proxy
    └── src/
        ├── App.jsx                 # Application state and shortcut listeners
        ├── api.js                  # Proxy fetch layer and health checkers
        ├── storage.js              # LocalStorage chat persistence
        └── components/
            ├── Header.jsx          # Live service connectivity status indicators
            ├── Sidebar.jsx         # Collapsible history and new chat controls
            ├── WelcomeScreen.jsx   # Hero section and UML suggested questions
            ├── ChatInterface.jsx   # Conversation thread and message flow
            ├── MessageBubble.jsx   # Markdown, code blocks, latency & copy
            ├── SourcePanel.jsx     # Verified page citation drawer
            ├── ChatInput.jsx       # Multi-line input with auto-resize
            └── LoadingIndicator.jsx# Animated thinking indicator
```

---

## 🔒 Security & Privacy

- **Air-Gapped Operation:** All natural language processing, vector searching, and model inference occur locally on `localhost`.
- **Zero Data Leakage:** Student questions, conversation history, and course materials are never transmitted to external servers.
- **No Cloud Subscription Required:** Entirely free and open-source software stack.

---

## 👥 Authors & Academic Context
Developed as a capstone project for Computer Science Engineering.  
*Subject:* Object-Oriented Modeling and Design / Software Engineering  
*Domain:* Local Small Language Models (SLMs) and Retrieval-Augmented Generation (RAG).
