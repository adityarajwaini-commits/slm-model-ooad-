# Scholar AI: Comprehensive Viva & Defense Preparation Guide

This document contains 15 technical questions and answers designed for academic project defense, oral examinations, and technical vivas.

---

### Q1: What is Retrieval-Augmented Generation (RAG), and why choose it over fine-tuning for this project?
**Answer:**  
Retrieval-Augmented Generation (RAG) is an architectural pattern that combines an information retrieval system with a generative language model. Instead of relying solely on the model's internal pre-trained memory, RAG searches an external knowledge repository (in our case, ChromaDB containing 1,501 embedded textbook chunks), retrieves the most relevant passages based on semantic similarity, and injects them into the model's prompt context at inference time.  
We chose RAG over fine-tuning because:
1. **Precise Citations:** RAG allows direct attribution and verified page citations (`[Page 163]`), which fine-tuning cannot reliably guarantee.
2. **Zero Catastrophic Forgetting:** Fine-tuning can corrupt general reasoning capabilities, whereas RAG keeps the base model frozen.
3. **Hardware Efficiency:** Fine-tuning an LLM requires high-end data-center GPUs with large VRAM; RAG runs effectively on consumer GPUs (NVIDIA RTX 3050 4GB).
4. **Immediate Knowledge Updates:** Updating the curriculum only requires re-indexing the vector database, not an expensive multi-hour re-training pipeline.

---

### Q2: Did you train or modify the weights of the language model?
**Answer:**  
No. The underlying neural weights of `qwen2.5:3b` are completely frozen and unmodified. Describing RAG as "training" is technically inaccurate. All domain grounding occurs dynamically in the prompt context: the model acts as a reasoning and synthesis engine over the factual excerpts retrieved from the vector database.

---

### Q3: Why did you choose Qwen 2.5 3B instead of larger models like Llama 3 8B or Mistral 7B?
**Answer:**  
The choice was driven by hardware constraints and latency optimization for local execution:
- Our host machine features an **NVIDIA RTX 3050 Laptop GPU with 4 GB of VRAM**.
- An 8B parameter model quantized to 4 bits requires approximately 5.5 to 6.0 GB of VRAM, exceeding our physical hardware limit and causing severe CPU offloading bottlenecks (~3 to 5 tokens/second).
- `qwen2.5:3b` with 4-bit quantization (`Q4_K_M`) occupies only **1.9 GB of VRAM**, allowing the entire model and KV cache to fit comfortably in GPU memory alongside the embedding model.
- It delivers high throughput (**~74 tokens/second**) while scoring exceptionally high on academic benchmark reasoning tasks (MMLU and GSM8K) for its size class.

---

### Q4: What is the embedding model used, and what does it do?
**Answer:**  
We utilize **`nomic-embed-text:latest`**, an open-weight embedding model featuring a 137M parameter transformer architecture.  
It converts variable-length text chunks and user queries into dense numerical vectors of fixed dimension (**768 dimensions**). In this vector space, texts with similar semantic concepts reside geometrically close to one another, enabling cosine distance calculations to find relevant textbook excerpts even when the query uses different terminology than the book.

---

### Q5: What was your text extraction and chunking methodology?
**Answer:**  
We engineered a custom sentence-boundary chunker using **PyMuPDF (`fitz`)**:
1. **Header/Footer Stripping:** Stripped running headers, chapter top banners, and solitary printed page numbers to avoid polluting embeddings with repeated text.
2. **Page Bounding:** Chunks are strictly confined within individual page boundaries. A chunk never spans across page splits, guaranteeing that every citation points to one unambiguous printed page.
3. **Sentence Boundary Splitting:** Uses regex-based sentence segmentation (`[.!?]\s+`) with a recursive whitespace fallback to ensure words and definitions are never cut in half.
4. **Chunk Sizing:** Maximum chunk size is strictly enforced at **1,000 characters** with a **150-character sliding overlap** to preserve contextual continuity between adjacent sentences.

---

### Q6: How did you handle printed page number offsets versus PDF physical page numbers?
**Answer:**  
Textbooks contain front matter (cover, title page, copyright, table of contents, preface) that causes a discrepancy between the PDF reader's sequential page index and the printed page number in the book.  
Through systematic inspection of 11 anchor points across the textbook (e.g., Chapter 1 start, Chapter 3 start, Index start), we established and verified a deterministic formula:
$$\text{Book Page} = \text{PDF Page} - 19$$
PDF page 20 corresponds exactly to printed Book Page 1. Our ingestion engine embeds this calculated `book_page` in the metadata of every single chunk.

---

### Q7: How does ChromaDB index and retrieve chunks? What distance metric is used?
**Answer:**  
ChromaDB uses an approximate nearest neighbor (ANN) search algorithm based on **HNSW** (Hierarchical Navigable Small World graphs).  
We configure ChromaDB with **Cosine Distance** as the distance metric:
$$D_{\text{cosine}}(u, v) = 1 - \frac{u \cdot v}{\|u\|_2 \|v\|_2}$$
A distance of `0.0` represents identical vector directions (perfect semantic match). When querying, we fetch the **Top-K = 5** closest chunks and apply a distance threshold cutoff (`MIN_DISTANCE = 1.2`) to discard irrelevant passages.

---

### Q8: What is the role of n8n in your architecture? Why not connect the frontend directly to Python?
**Answer:**  
**n8n** acts as the workflow orchestration and middleware gateway:
1. **Decoupling:** Decouples the user interface from low-level backend service implementations.
2. **Input Validation:** Inspects and sanitizes webhook payloads, rejecting malformed requests before GPU memory is consumed.
3. **Pipeline Observability:** Provides visual execution tracking, retry logic, error handling, and latency profiling for every incoming query.
4. **Future Extensibility:** Allows seamless addition of pre-processing filters, multi-step LLM routing, analytics logging, or notification dispatchers without modifying the frontend code.

---

### Q9: How do you prevent model hallucinations on out-of-scope questions?
**Answer:**  
Hallucination mitigation is handled at both the retrieval and prompt engineering layers:
1. **Strict Context Boundary:** The system prompt explicitly commands: *"Answer the student's question directly and ONLY based on the provided textbook excerpts below. Do not use outside knowledge."*
2. **Explicit Refusal Instruction:** *"If the textbook excerpts do not mention or explain the topic, reply exactly: 'I could not find this in the textbook.'"*
3. **Distance Filtering:** If retrieved chunks have high cosine distances (poor semantic relevance), the system recognizes the lack of context and triggers an honest refusal. In our benchmarks, out-of-scope questions like Shor's algorithm resulted in an immediate 100% accurate refusal.

---

### Q10: Why did you configure a reverse proxy in Vite? What problem does it solve?
**Answer:**  
In web development, browsers enforce the **Same-Origin Policy (SOP)**. When the frontend running at `http://localhost:5173` makes an asynchronous `fetch()` request directly to the n8n webhook at `http://localhost:5678` or query server at `:5006`, the browser blocks the request due to **Cross-Origin Resource Sharing (CORS)** restrictions unless the backend sets explicit CORS headers.  
By configuring Vite's built-in development proxy (`server.proxy` in `vite.config.js`), client requests are sent to `/api/chat` on port 5173. The Node.js server proxies the request internally on the server-to-server layer where browser SOP does not apply, completely eliminating CORS failures.

---

### Q11: What are the measured performance statistics of the system?
**Answer:**  
Across our automated test benchmarks:
- **Total Ingested Chunks:** 1,501 chunks covering 501 pages (1,215,627 characters).
- **Embedding Generation Latency:** ~200 to 250 milliseconds.
- **ChromaDB Vector Retrieval:** ~25 to 35 milliseconds.
- **LLM Generation Speed:** ~70 to 75 tokens/second on NVIDIA RTX 3050 GPU.
- **End-to-End Response Time:** ~5.5 to 11.8 seconds (average **6.8 seconds**).
- **Citation Accuracy:** 100% verified against printed textbook page numbers.

---

### Q12: How does this system compare to commercial cloud solutions (ChatGPT, Claude)?
**Answer:**  

| Feature | Scholar AI (Our Project) | Commercial Cloud AI |
| :--- | :--- | :--- |
| **Privacy & Security** | 100% local; zero data leaves machine | Prompts logged/stored on corporate servers |
| **Operational Cost** | $0.00 (completely free & open-source) | Monthly subscription or pay-per-token API fees |
| **Network Requirement**| Works completely offline / air-gapped | Requires stable high-speed internet connection |
| **Syllabus Alignment** | Strictly bounded to the chosen textbook | Prone to using external definitions not in syllabus |
| **Hallucination Risk** | Bounded with verified page citations | Can fabricate plausible-sounding falsehoods |

---

### Q13: What happens if a student types a query with synonyms or different phrasing?
**Answer:**  
Because we use **dense vector embeddings** rather than traditional keyword/lexical search (like BM25 or SQL `LIKE`), semantic meaning is preserved. For example, asking *"How does an assembly class manage constituent parts?"* successfully retrieves the section on *Aggregation and Composition* because the embedding model maps those conceptual phrases into nearby vector coordinates.

---

### Q14: What are the current limitations of the project?
**Answer:**  
1. **Text-Only Processing:** The current ingestion pipeline extracts text and tables; diagrams, figures, and UML visual drawings are represented through their textual captions and descriptions rather than multimodal vision processing.
2. **Single-Document Scope:** The current database indexes one 501-page textbook. Expanding to multiple textbooks requires document-level namespacing in ChromaDB.
3. **Sequential Generation:** Because generation runs on a local 4GB GPU, concurrent queries from multiple simultaneous users would queue rather than process in parallel.

---

### Q15: What future enhancements would you propose for Phase 8 / Version 2?
**Answer:**  
1. **Multimodal RAG:** Incorporate small vision-language models (such as `qwen2-vl:2b` or `minicpm-v`) to directly index and analyze UML class diagrams, sequence charts, and statecharts visually.
2. **Hybrid Search:** Combine BM25 lexical keyword matching with dense vector embeddings (Hybrid RAG) using Reciprocal Rank Fusion (RRF) for improved precision on exact code identifiers and syntax keywords.
3. **Cross-Encoder Re-Ranking:** Introduce a lightweight re-ranker model (like `bge-reranker-small`) to re-score the top-10 retrieved chunks before passing the top-3 to the LLM.
4. **PDF Viewer Integration:** Add an embedded PDF viewer in the frontend that automatically scrolls to and highlights the cited page when the student clicks a citation badge.
