# CODERED'26 – Interactive Code Intelligence Platform

> **Understand. Explore. Predict.**  
> A complete, functional hackathon prototype that automatically analyzes Python repositories, builds dependency graphs, and provides AI-assisted code exploration.

---

## 🎯 Core Features

### ✅ Automatic Python AST Analysis
- Parses every `.py` file in uploaded repositories
- Extracts functions, classes, imports, and function calls
- Resolves cross-file dependencies (confirmed vs. inferred)
- **No manual configuration required**

### ✅ Interactive Dependency Graph
- React Flow visualization with files, functions, and classes as nodes
- Call edges, import edges, and inheritance relationships
- Click any node to explore its callers, callees, and source code
- Zoom, pan, search, and highlight

### ✅ Change Impact Analysis
- Select any function and discover which components depend on it
- Reverse graph traversal to identify potential breaking changes
- Clear distinction between confirmed and inferred impacts

### ✅ Execution Flow Visualization
- Static call-tree generation from any entry point
- Shows function call sequences and decision branches
- Labeled as approximation (not runtime trace)

### ✅ AI Code Assistant
- Natural-language Q&A about your codebase
- Context built from actual parsed graph + source snippets
- Falls back to rule-based answers if AI unavailable
- References file names and line numbers

### ✅ Repository Upload & Management
- ZIP upload with security validation (path traversal protection)
- File size and count limits
- Automatic extraction and ignored-directory filtering
- Sample repository included for instant demo

---

## 🏗️ Architecture

```
codered-platform/
├── backend/                # FastAPI + Python AST analyzer
│   ├── app/
│   │   ├── main.py        # FastAPI app entry point
│   │   ├── database.py     # SQLite + SQLAlchemy
│   │   ├── models.py       # DB models (Projects, Files, Nodes, Edges)
│   │   ├── schemas.py      # Pydantic request/response schemas
│   │   ├── config.py       # Settings (AI provider, upload limits)
│   │   ├── routes/         # API endpoints
│   │   │   ├── projects.py     # Upload, list, delete
│   │   │   ├── analysis.py     # Analyze, get file source
│   │   │   ├── graph.py        # Graph, node details, dependencies
│   │   │   ├── impact.py       # Change impact analysis
│   │   │   └── chat.py         # AI chat + execution flow
│   │   ├── services/       # Core logic
│   │   │   ├── ast_analyzer.py      # Python AST parsing
│   │   │   ├── graph_service.py     # NetworkX graph ops
│   │   │   ├── repository_service.py # File tree, persistence
│   │   │   └── ai_service.py        # LLM + rule-based Q&A
│   │   └── utils/
│   │       └── zip_handler.py   # Safe ZIP extraction
│   ├── tests/
│   │   └── test_analyzer.py    # Pytest suite
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/               # React + TypeScript + Vite
│   ├── src/
│   │   ├── pages/          # LandingPage, Dashboard, UploadPage, ExplorerPage
│   │   ├── components/     # FileExplorer, CodeGraph, NodePanel, AIChatPanel, etc.
│   │   ├── services/       # Axios API client
│   │   ├── types/          # TypeScript interfaces
│   │   ├── App.tsx         # React Router
│   │   ├── main.tsx        # App entry
│   │   └── index.css       # Tailwind CSS
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
│
├── sample-repository/      # Built-in demo project
│   ├── main.py
│   ├── auth.py
│   ├── database.py
│   ├── session.py
│   └── api.py
│
├── install.bat             # One-click setup (Python + npm packages)
├── start-backend.bat       # Launch FastAPI backend
├── start-frontend.bat      # Launch Vite dev server
└── README.md               # This file
```

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.13** (located at `C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe`)
- **Node.js v26.15** (located at `C:\msys64\ucrt64\bin\`)
- **Git** (optional, for cloning)

### Installation

1. **Install dependencies:**
   ```bat
   cd C:\codered-platform
   install.bat
   ```
   This will:
   - Install Python packages (FastAPI, SQLAlchemy, NetworkX, pytest, etc.)
   - Install npm packages (React, Vite, React Flow, Tailwind, Axios, Lucide icons)
   - Run backend unit tests to verify setup

2. **Start the backend:**
   ```bat
   start-backend.bat
   ```
   Backend runs on **http://localhost:8000**  
   Swagger docs: **http://localhost:8000/docs**

3. **Start the frontend:** (in a new terminal)
   ```bat
   start-frontend.bat
   ```
   Frontend runs on **http://localhost:5173**

4. **Open your browser:**
   Navigate to **http://localhost:5173**

---

## 📖 Usage

### Landing Page
- Professional dark-themed landing with feature cards
- **Get Started** → Upload page
- **View Projects** → Dashboard

### Upload a Repository
1. Click **Upload Repository**
2. Package your Python project as a ZIP file
3. Drop it into the upload zone
4. Click **Upload & Analyze**
5. Wait for AST parsing to complete (~3-10 seconds for small projects)
6. Redirected to Explorer automatically

### Sample Project
- Click **Try Sample Project** from the Dashboard
- Instantly loads a pre-built authentication system with 5 files
- Demonstrates:
  - `main.py` → `auth.py` → `database.py` call chain
  - Session management functions
  - API request handlers
  - Login execution flow

### Explore Your Codebase
1. **Left Panel:** File tree with expandable folders and function lists
2. **Center Panel:** Interactive graph
   - **Files** (orange nodes)
   - **Functions** (purple nodes)
   - **Classes** (pink nodes)
   - **Edges:** calls (animated), imports, contains, inherits
   - Click nodes to select
   - Search bar in top nav
3. **Right Panel:** Tabbed interface
   - **Node Details Tab:**
     - Caller list
     - Callee list
     - Source code with line numbers
     - **Analyze Impact** button → shows reverse dependencies
     - **Execution Flow** button → static call tree
   - **AI Assistant Tab:**
     - Ask natural-language questions
     - Get answers grounded in graph + source
     - Suggested questions
     - Chat history persisted

---

## 🧪 Testing

### Backend Tests
```bash
cd backend
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m pytest tests\test_analyzer.py -v
```

Tests cover:
- File analyzer (imports, functions, classes, calls, params)
- Repository analyzer (cross-file call resolution)
- Graph builder (NetworkX)
- Dependency queries
- Impact analysis (reverse BFS)
- ZIP security (path traversal prevention)

### Sample Output
```
tests/test_analyzer.py::TestFileAnalyzer::test_extracts_imports PASSED
tests/test_analyzer.py::TestFileAnalyzer::test_extracts_functions PASSED
tests/test_analyzer.py::TestFileAnalyzer::test_function_call_extraction PASSED
tests/test_analyzer.py::TestRepositoryAnalyzer::test_full_analysis PASSED
tests/test_analyzer.py::TestRepositoryAnalyzer::test_cross_file_calls PASSED
tests/test_analyzer.py::TestGraphService::test_compute_impact PASSED
tests/test_analyzer.py::TestZipHandler::test_path_traversal_blocked PASSED
```

---

## 🔧 Configuration

### AI Provider Setup
Create `backend/.env` from `.env.example`:

```env
# Choose one AI provider
OPENAI_API_KEY=sk-...
# ANTHROPIC_API_KEY=sk-ant-...
# GROQ_API_KEY=gsk_...

AI_PROVIDER=openai  # openai | anthropic | groq | rule_based

# Optional model overrides
OPENAI_MODEL=gpt-4o-mini
```

If no API key is set, the system automatically uses **rule-based analysis** mode (deterministic, graph-traversal-based answers).

### Upload Limits
In `backend/.env`:
```env
MAX_UPLOAD_MB=50
UPLOAD_DIR=uploads
DATABASE_URL=sqlite+aiosqlite:///./codered.db
```

---

## 🎨 UI/UX Design

### Theme
- **Background:** `#09090F` (pure black)
- **Sidebar:** `#11111B` (dark gray)
- **Cards:** `#171722` (slate)
- **Primary:** `#8B5CF6` (violet)
- **Secondary:** `#A855F7` (purple)
- **Accent:** `#F59E0B` (amber)
- **Success:** `#22C55E` (green)
- **Danger:** `#EF4444` (red)

### Typography
- Font: Inter, Segoe UI, system-ui
- Monospace: for code, node names, file paths
- Gradient text: hero headings

### Components
- Rounded cards (`rounded-xl`)
- Subtle borders (`border-white/5`)
- Glow effects on interactive elements
- Smooth transitions (`transition-colors`)
- Custom scrollbars
- React Flow with dark background override

---

## 📊 Database Schema

### Projects
- id, project_name, repository_name, repository_path, created_at, analysis_status

### Files
- id, project_id, file_path, file_name, language, total_lines

### Nodes
- id, project_id, node_id, node_type, name, file_path, start_line, end_line, metadata_json

### Edges
- id, project_id, source_node_id, target_node_id, relationship_type, confidence

### ChatHistory
- id, project_id, question, answer, created_at

---

## 🔐 Security

### ZIP Upload
- Path traversal detection (blocks `../../` attacks)
- File size limit (default 50 MB)
- File count limit (2000 files max)
- Safe extraction to isolated directory
- Ignored directories: `node_modules`, `.git`, `__pycache__`, `.venv`, `dist`, `build`

### Source Code Execution
- **Never executed**
- Parser uses Python's `ast` module only (read-only static analysis)
- Uploaded files stay in `uploads/` directory

### CORS
- Backend allows `localhost:5173` and `localhost:3000` (dev servers)
- Configured in `backend/app/main.py`

---

## 🧩 Key Technologies

### Backend
- **FastAPI** – async REST API framework
- **Uvicorn** – ASGI server
- **SQLAlchemy** – async ORM
- **SQLite** – embedded database
- **Pydantic** – request/response validation
- **NetworkX** – graph algorithms
- **Python ast module** – source code parsing
- **pytest** – testing framework

### Frontend
- **React 18.3** – UI framework
- **TypeScript** – type safety
- **Vite 6** – build tool
- **React Flow 12** – graph visualization
- **Tailwind CSS 3** – utility-first CSS
- **Axios** – HTTP client
- **Lucide React** – icon set
- **React Router 7** – routing

---

## 📈 Future Enhancements

### Language Support
- JavaScript/TypeScript (via Tree-sitter)
- Java, Go, Rust (additional parsers)
- Multi-language repos

### Advanced Features
- Real runtime tracing integration (optional)
- Git commit history analysis
- Dependency version tracking
- Security vulnerability scanning
- Code quality metrics
- Automated refactoring suggestions

### Deployment
- Docker containerization
- Cloud deployment (AWS, Azure, GCP)
- PostgreSQL for multi-user scenarios
- Redis for caching graph data

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new features
4. Run existing tests to ensure no breakage
5. Submit a pull request

---

## 📄 License

This is a hackathon prototype built for CODERED'26. All rights reserved.

---

## 🏆 Hackathon Deliverables

✅ **Fully functional end-to-end platform**  
✅ **Professional dark-themed UI**  
✅ **Real Python AST parsing (not fake data)**  
✅ **Interactive React Flow graph**  
✅ **Working backend REST APIs with Swagger docs**  
✅ **SQLite persistence**  
✅ **Sample repository for live demo**  
✅ **Backend unit tests**  
✅ **Security-validated ZIP upload**  
✅ **AI-powered code assistant with fallback mode**  
✅ **Change impact analysis**  
✅ **Execution flow visualization**  
✅ **Complete installation scripts**  
✅ **Comprehensive README**

---

## 📞 Support

For issues or questions:
1. Check Swagger docs at `http://localhost:8000/docs`
2. Review backend logs in the terminal running `start-backend.bat`
3. Check frontend logs in the terminal running `start-frontend.bat`
4. Inspect browser console (F12) for frontend errors

---

## 🎉 Demo Instructions

1. **Run install.bat** (one-time setup)
2. **Run start-backend.bat** in one terminal
3. **Run start-frontend.bat** in another terminal
4. Open **http://localhost:5173** in your browser
5. Click **Try Sample Project** for instant demo
6. Or upload your own Python repository ZIP

The sample project demonstrates:
- Login flow: `main.start()` → `auth.login()` → `database.check_user()`
- Session management via `session.py`
- API handlers in `api.py`
- Impact analysis: selecting `check_user()` shows all callers up the chain
- Execution flow: selecting `start()` shows the full call tree

---

**Built with ❤️ for CODERED'26**
