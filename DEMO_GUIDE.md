# Scholar AI: Project Demonstration Guide

This guide provides a structured, timed walkthrough for presenting **Scholar AI** to professors, technical evaluators, or project examiners. Follow this script for a smooth 3 to 5-minute live demonstration.

---

## ⚡ Pre-Demo Checklist (2 Minutes Before Demo)

1. Make sure **Docker Desktop** is running (green status icon in taskbar).
2. Double-click `Start-Scholar-AI.bat` in the project root folder.
3. Verify the browser opens automatically to `http://localhost:5173`.
4. Check the top header in the browser: all three indicators (**Query**, **ChromaDB**, **Ollama**) should display green dots with the badge **"All systems online"**.

---

## 🎙️ Timed Demonstration Flow (4 Minutes)

### Minute 1: The Problem & Local Architecture Overview
- **Opening Statement:**  
  *"Good morning/afternoon, evaluators. Today I am presenting Scholar AI, a 100% offline, privacy-preserving academic assistant tailored specifically for our Object-Oriented Modeling and Design curriculum."*
- **Highlight Key Differentiator:**  
  *"Unlike cloud-based tools like ChatGPT or Copilot, Scholar AI runs entirely on consumer hardware—my local NVIDIA RTX 3050 GPU. It incurs zero API costs, protects educational data privacy, and completely grounds its answers in our course textbook using Retrieval-Augmented Generation (RAG). Note that we do not alter model weights; rather, we retrieve relevant textbook sections dynamically."*
- **Point to the Header:**  
  Show the green indicator dots in the top right:
  - **Query Server:** Local Python REST engine on port `5006`.
  - **ChromaDB:** Local vector database container on port `8000` storing 1,501 embedded textbook chunks.
  - **Ollama Engine:** Local SLM inference on port `11434` running `qwen2.5:3b` and `nomic-embed-text`.

---

### Minute 2: Grounded Q&A & Textbook Citations
- **Action:** Click the first suggested question card on the welcome screen:  
  **"What is the difference between aggregation and composition in UML?"**
- **While Generating (~8 to 12 seconds):**  
  Explain the background pipeline:
  *"Right now, the student query is sent via an n8n webhook, converted into a 768-dimensional vector by nomic-embed-text, matched against 1,501 textbook chunks in ChromaDB using cosine similarity, and passed with strict grounding prompts to Qwen 2.5 3B."*
- **Explain the Answer:**  
  Show that the response provides clear, textbook-grounded definitions (assembly-part relationship, lifetime dependency) with bracketed page citations: `[Page 163]`, `[Page 428]`.

---

### Minute 3: The Source Inspector (Proof of Grounding)
- **Action:** Click the **"3 sources"** button at the bottom of the assistant message bubble.
- **Explain:**  
  *"This is our Source Inspector drawer. It displays the exact printed book page numbers, matching chapter headers, relevance scores, and verbatim excerpts from the textbook. For example, Page 163 defines object aggregation, and Page 428 provides the glossary definition of composition. This allows students and professors to verify every single claim."*
- **Action:** Click on the first source card to expand the verbatim excerpt.

---

### Minute 4: Hallucination Prevention & Out-of-Domain Guard
- **Action:** Type an out-of-scope question into the chat input:  
  *"How do quantum computers execute Shor's algorithm?"* (or *"What is the recipe for chocolate cake?"*)
- **Press Enter and observe result:**  
  The system responds honestly:  
  **"I could not find this in the textbook."** (accompanied by an amber caution banner).
- **Explain to Evaluator:**  
  *"One of the most critical challenges in academic AI is hallucination. Standard models fabricate answers when uncertain. In Scholar AI, if retrieved chunks have low semantic similarity, our strict system prompt forces the model to decline answering rather than guessing. This guarantees academic integrity."*

---

### Closing Features Showcase (30 Seconds)
1. **Copy Functionality:** Click "Copy" on any message bubble (turns into a green checkmark).
2. **Keyboard Shortcut:** Press `Ctrl+K` (or `⌘K`) to instantly open a new conversation thread.
3. **Persistent History:** Point out the left sidebar displaying past chat threads saved locally in browser storage.
4. **Shutdown Demo:** Mention `Stop-Scholar-AI.bat` for clean container and process shutdown.

---

## 🛠️ Quick Troubleshooting Guide

| Issue | Cause | Instant Fix |
| :--- | :--- | :--- |
| Header shows amber/red status dot | One of the local services is starting or stopped | Run `Start-Scholar-AI.bat` again, or check `docker ps` in terminal |
| Webhook returns timeout or error | Query server background process was terminated | In a terminal, run `python src/query_server.py` |
| Browser shows "connection refused" on 5173 | Vite dev server not started | Open terminal, `cd frontend`, run `npm run dev` |
| Inference takes longer than 15s | First query after boot (model loading into GPU VRAM) | Subsequent queries run significantly faster (~5-7s) once weights are cached in VRAM |
