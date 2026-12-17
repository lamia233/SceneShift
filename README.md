# ✨ SceneShift — Living Photographs

### Every photograph has a story. SceneShift lets you talk to it.

SceneShift transforms ordinary photographs into interactive, AI-powered experiences. Instead of simply viewing an image, explore the objects inside it, interact with them through conversations, discover hidden details, and bring the entire scene to life through AI-generated storytelling.

Upload a photograph. Discover its world. Start a conversation.

---

## 🌌 Overview

Traditional photographs capture moments, but they don't let us interact with the things inside them.

**SceneShift changes that.**

Powered by multimodal AI and computer vision, SceneShift analyzes photographs, identifies visible objects, estimates their positions, and transforms them into interactive elements.

Users can select individual objects, ask questions, explore the entire scene, listen to responses, and generate creative stories based on the objects in their photographs.

The goal is to make every photograph an explorable, conversational world.

## 🚀 Key Features

### 🔍 AI-Powered Object Discovery
- Analyze uploaded photographs using multimodal vision AI.
- Identify visible objects and their categories.
- Generate contextual descriptions and interesting facts.
- Estimate object positions using normalized bounding boxes.
- Display interactive hotspots over detected objects.

### 💬 Talk to Any Object
- Select an object directly from a photograph.
- Open an individual object conversation panel.
- Ask questions about its appearance, function, materials, and surroundings.
- Explore object-specific facts and contextual information.

### 🌍 Talk to the Entire Scene
- Interact with the photograph as a complete environment.
- Ask questions about the scene and its surroundings.
- Explore relationships between visible objects.
- Discover contextual details through conversational AI.

### 📖 Bring the Scene to Life
Transform photographs into AI-generated stories using five storytelling genres:

- Funny
- Mystery
- Adventure
- Emotional
- Educational

Stories can incorporate clickable references to objects within the original photograph.

### 🎙️ Voice Interaction
- Speech-to-text microphone input.
- Text-to-speech responses.
- Play, pause, and stop voice playback.
- Text-based fallback for unsupported browsers.

### 🖼️ Interactive Photography Workspace
- Drag-and-drop image uploading.
- Local file browser.
- JPG, JPEG, PNG, and WEBP support.
- Image validation and configurable size limits.
- Replace-image functionality.
- Responsive, aspect-ratio-aware object hotspots.

### 📴 Offline Demo Mode
Explore SceneShift without an API key through a bundled interactive café demonstration.

Includes:
- A sample photograph.
- Eight pre-generated interactive objects.
- Object conversations.
- Scene conversations.
- Five storytelling experiences.

Offline demo responses are clearly distinguished from live AI-generated results.

---

## 🏗️ System Architecture

SceneShift follows a frontend-backend architecture with a modular AI provider integration.

```text
                 SCENESHIFT
                     |
          +----------+----------+
          |                     |
      FRONTEND               BACKEND
          |                     |
     React + Vite          FastAPI Server
          |                     |
          |              Image Validation
          |                     |
          |              Image Preprocessing
          |                     |
          |              AI Provider Engine
          |                     |
          |              Gemini Vision API
          |                     |
          |              Structured JSON
          |                     |
          +----------<----------+
          |
     Interactive Scene
          |
     +----+------------------+
     |           |           |
  Objects     Scene       Stories
  Chat        Chat        & Voice
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Python, FastAPI |
| AI Integration | Google Gemini API |
| HTTP Client | HTTPX |
| Image Processing | Pillow |
| Data Validation | Pydantic |
| Testing | Pytest, Vitest |
| Voice | Web Speech API |
| Development | VS Code, PowerShell |

---

## 🧠 AI Processing Pipeline

SceneShift transforms an uploaded photograph into a structured interactive scene.

**1. Image Upload**

The user uploads a photograph through the interactive workspace.

**2. Image Validation and Preprocessing**

The backend validates the image format and size, then prepares an optimized image for vision analysis.

**3. Visual Understanding**

The configured multimodal AI provider analyzes the photograph and identifies important visible objects.

**4. Structured Scene Generation**

The AI returns structured JSON containing detected objects, descriptions, categories, and normalized bounding-box coordinates.

**5. Schema Validation**

Pydantic validates the generated scene data before it reaches the frontend.

**6. Interactive Visualization**

The frontend uses the returned coordinates to position interactive hotspots over the original photograph.

**7. Conversational Interaction**

Users can interact with individual objects or the entire scene through AI-powered conversations.

**8. Story Generation**

SceneShift can transform the detected objects and scene context into interactive stories.

---

## 🛠️ Installation and Setup

### Prerequisites

Install the following before running SceneShift:

- Python 3.12+
- Node.js
- npm
- Google Gemini API key (required for live AI analysis)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/SceneShift.git

cd SceneShift
```

### 2. Backend Setup

Navigate to the backend directory:

```powershell
cd backend
```

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure:

```env
AI_PROVIDER=gemini
AI_API_KEY=YOUR_GEMINI_API_KEY
AI_MODEL=YOUR_SUPPORTED_GEMINI_MODEL
AI_BASE_URL=

BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000

MAX_IMAGE_SIZE_MB=10
AI_TIMEOUT_SECONDS=180
RATE_LIMIT_PER_MINUTE=30
```

Use a Gemini model supported by your Google AI Studio account and the application's API integration.

**Security:** Never commit `.env` or expose API keys in frontend code, screenshots, logs, or public repositories.

### 4. Start the Backend

From the `backend` directory:

```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend health endpoint:

```text
http://127.0.0.1:8000/api/health
```

### 5. Frontend Setup

Open another terminal:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open the local URL printed by Vite, normally:

```text
http://127.0.0.1:5173
```

If that port is occupied, Vite may automatically select another available port.

Make sure the backend CORS configuration allows the actual frontend origin.

---

## 🧪 Testing

SceneShift includes automated backend and frontend tests.

### Backend Tests

```powershell
pytest tests/backend/test_api.py -v
```

### Frontend Tests

```powershell
npm test -- --run
```

### Production Build

```powershell
npm run build
```

Automated tests cover image validation, AI response handling, JSON extraction, schema validation, object conversations, scene conversations, storytelling, and offline demo functionality.

Mocked tests verify application behavior without requiring a live AI request. Live provider integration must be tested separately.

---

## 📂 Project Structure

```text
SceneShift/
│
├── assets/
│   └── demo/
│
├── backend/
│   ├── app/
│   │   ├── config/
│   │   ├── schemas/
│   │   ├── prompts/
│   │   ├── services/
│   │   ├── routes/
│   │   └── main.py
│   │
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── public/
│   │   └── demo/
│   │
│   ├── src/
│   │   ├── components/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── test/
│   │   └── App.tsx
│   │
│   └── package.json
│
├── tests/
│   └── backend/
│       └── test_api.py
│
├── .env.example
├── .gitignore
├── README.md
└── DEMO_GUIDE.md
```

---

## 🔐 Privacy and Security

SceneShift is designed with privacy-conscious image handling.

- API keys are stored on the backend.
- Images are processed through the backend for live AI analysis.
- Temporary image files are cleaned up after processing.
- Image and conversation data are held in browser session memory rather than persistent application storage.
- API keys and image contents should never appear in logs.

Uploaded photographs are sent to the configured AI provider when live analysis is requested. Users should review that provider's data-handling policies before uploading sensitive photographs.

---

## ⚡ Current Development Status

SceneShift is an actively developing project.

| Component | Status |
|---|---|
| Landing Page | Implemented |
| Image Upload Workspace | Implemented |
| Offline Demo Mode | Implemented |
| Interactive Object Hotspots | Implemented |
| Object Conversations | Implemented |
| Scene Conversations | Implemented |
| AI Storytelling | Implemented |
| Voice Interaction | Implemented |
| Gemini Vision Integration | Implemented |
| Structured JSON Validation | Implemented |
| Live AI Performance Optimization | In Progress |
| Cross-Image Reliability Testing | In Progress |

The application has passed automated backend and frontend tests and has demonstrated successful live Gemini scene analysis. Additional testing is underway to improve inference latency, reliability, object localization, and end-to-end browser behavior.

---

## 🗺️ Future Roadmap

- [ ] Improve live vision-analysis speed and reliability.
- [ ] Improve object localization accuracy.
- [ ] Expand contextual scene reasoning.
- [ ] Improve object-to-object relationship understanding.
- [ ] Support more AI vision providers.
- [ ] Introduce persistent user-created scenes.
- [ ] Add scene collections and sharing.
- [ ] Explore video-based interactive environments.
- [ ] Develop richer multimodal interactions.

---

## 🎯 Vision

A photograph should be more than a frozen moment.

It should be something you can explore, question, understand, and experience.

SceneShift aims to bridge the gap between visual perception and interactive intelligence, making the world inside every photograph feel alive.

**See beyond the photograph. Talk to your world.**

---

## 👩‍💻 Development

Built as an independent AI-powered software project exploring the possibilities of multimodal AI, computer vision, and conversational interaction.

## 📄 License

License: To be determined.

---

**SceneShift — Living Photographs.**
