# ✨ SceneShift — Living Photographs

> **Every photograph has a story. SceneShift lets you talk to it.**

SceneShift transforms ordinary photographs into interactive, AI-powered experiences. Instead of simply viewing an image, users can explore the objects inside it, interact with them through conversations, discover hidden details, and bring the entire scene to life through AI-generated storytelling.

**Upload a photograph. Discover its world. Start a conversation.**

---

## 🌌 1. Product Overview

Traditional photographs capture moments, but they don't let us interact with the things inside them.

**SceneShift changes that.**

Powered by multimodal AI and computer vision, SceneShift analyzes photographs, identifies visible objects, estimates their positions, and transforms them into interactive elements.

Users can select individual objects, ask questions, explore the entire scene, listen to AI-generated responses, and create stories based on the objects in their photographs.

The photograph itself becomes the interface.

Our vision is to make every photograph an explorable, conversational world.

---

## 🚀 2. Key Features

### 🔍 AI-Powered Object Discovery
- Analyze uploaded photographs using multimodal vision AI.
- Identify visible objects and their categories.
- Generate contextual descriptions and interesting facts.
- Estimate object positions using normalized bounding boxes.
- Display interactive hotspots over detected objects.

### 💬 Talk to Any Object
- Select individual objects directly from a photograph.
- Open dedicated object conversation panels.
- Ask questions about appearance, functionality, materials, and surroundings.
- Explore object-specific facts and contextual information.
- Maintain object-focused conversations with scene awareness.

### 🌍 Talk to the Entire Scene
- Interact with the photograph as a complete environment.
- Ask questions about the scene and its surroundings.
- Explore relationships between visible objects.
- Discover contextual details through conversational AI.

### 📖 Bring the Scene to Life
Transform photographs into AI-generated interactive stories using five storytelling genres:

- Funny
- Mystery
- Adventure
- Emotional
- Educational

Stories can incorporate clickable references to objects within the original photograph.

### 🎙️ Voice Interaction
- Browser-native speech-to-text microphone input.
- Text-to-speech responses.
- Play, pause, and stop voice playback.
- Text-based fallback for unsupported browsers.

### 🖼️ Interactive Photography Workspace
- Drag-and-drop image uploading.
- Local file browser.
- JPG, JPEG, PNG, and WEBP support.
- Image validation and configurable size limits.
- Image preview and replacement functionality.
- Responsive, aspect-ratio-aware object hotspots.

### 📴 Offline Demo Mode
Explore SceneShift without an API key through a bundled interactive café demonstration.

Includes:
- A sample café photograph.
- Eight pre-generated interactive objects.
- Object conversations.
- Scene conversations.
- Five storytelling experiences.

Offline demo responses are clearly distinguished from live AI-generated results.

---

## 🏗️ 3. System Architecture

SceneShift follows a modular frontend-backend architecture with configurable AI provider integration.

```text
                      SCENESHIFT
                          |
              +-----------+-----------+
              |                       |
          FRONTEND                 BACKEND
              |                       |
        React + Vite             FastAPI Server
              |                       |
        Image Upload            Image Validation
              |                       |
        Scene Viewer            Image Preprocessing
              |                       |
        Interactive             AI Provider Engine
        Hotspots                      |
              |              +--------+--------+
              |              |        |        |
              |            OpenAI   Gemini  Anthropic
              |              |        |        |
              +--------------+--------+--------+
                             |
                      Structured JSON
                             |
                      Schema Validation
                             |
                 +-----------+-----------+
                 |           |           |
              Objects      Scene       Stories
               Chat        Chat        & Voice
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS 3, CSS |
| Animations | Framer Motion |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Server | Uvicorn |
| AI Integration | OpenAI, Google Gemini, Anthropic |
| HTTP Client | HTTPX |
| Image Processing | Pillow |
| Data Validation | Pydantic |
| Testing | Pytest, Vitest, React Testing Library |
| Voice | Browser Web Speech API |
| Development | VS Code |

---

## 🧠 4. AI Processing Pipeline

SceneShift transforms an uploaded photograph into a structured interactive scene through the following pipeline.

**1. Image Upload**

The user uploads a photograph through the interactive photography workspace.

**2. Image Validation and Preprocessing**

The backend validates the image format and size, processes image orientation, and prepares an optimized image for vision analysis.

**3. Visual Understanding**

The configured multimodal AI provider analyzes the photograph and identifies important visible objects.

**4. Structured Scene Generation**

The AI generates structured JSON containing detected objects, descriptions, categories, contextual information, and normalized bounding-box coordinates.

**5. Schema Validation**

Pydantic validates the generated scene data before it reaches the frontend.

**6. Interactive Visualization**

The frontend uses the returned coordinates to position interactive hotspots over the original photograph.

**7. Conversational Interaction**

Users can interact with individual objects or the entire scene through AI-powered conversations.

**8. Story Generation**

SceneShift transforms detected objects and scene context into interactive stories across five storytelling genres.

---

## 📂 5. Project Structure

```text
SceneShift/
│
├── assets/
│   └── demo/
│       ├── cafe-scene.jpg
│       └── LICENSE.txt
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
│   ├── tests/
│   ├── requirements.txt
│   ├── .env.example
│   ├── .dockerignore
│   └── Dockerfile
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
│   ├── package.json
│   └── .env.example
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

## 🛠️ 6. Installation and Setup

### Prerequisites

Install the following before running SceneShift:

- Python 3.11+
- Node.js 20+
- npm
- Git
- An AI provider API key for live AI functionality

### Step 1: Clone the Repository

```bash
git clone https://github.com/lamia233/SceneShift.git

cd SceneShift
```

### Step 2: Backend Setup

Navigate to the backend directory:

```powershell
cd backend
```

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate the environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### Step 3: Configure Environment Variables

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Open `backend/.env` and configure your AI provider.

### Step 4: Start the Backend

From the `backend` directory:

```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend health endpoint:

```text
http://127.0.0.1:8000/api/health
```

### Step 5: Frontend Setup

Open another terminal and navigate to the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm.cmd install
```

Start the development server:

```powershell
npm.cmd run dev
```

Open the local URL printed by Vite, normally:

```text
http://127.0.0.1:5173
```

If that port is occupied, Vite may automatically select another available port.

Make sure the backend CORS configuration allows the actual frontend origin.

---

## 🔑 7. AI Provider Configuration

SceneShift supports configurable AI provider integration.

Set the following environment variables in `backend/.env`.

### Google Gemini

```env
AI_PROVIDER=gemini
AI_API_KEY=YOUR_GEMINI_API_KEY
AI_MODEL=gemini-2.0-flash
AI_BASE_URL=
```

### OpenAI

```env
AI_PROVIDER=openai
AI_API_KEY=YOUR_OPENAI_API_KEY
AI_MODEL=gpt-4o-mini
AI_BASE_URL=
```

### Anthropic Claude

```env
AI_PROVIDER=anthropic
AI_API_KEY=YOUR_ANTHROPIC_API_KEY
AI_MODEL=claude-sonnet-4-20250514
AI_BASE_URL=
```

Use model identifiers supported by your provider account and the application's integration.

Additional backend configuration:

```env
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000

MAX_IMAGE_SIZE_MB=10
AI_TIMEOUT_SECONDS=180
RATE_LIMIT_PER_MINUTE=30
```

An OpenAI-compatible vision endpoint can also be configured through `AI_BASE_URL` when supported by the selected integration.

**Security:** Never commit `.env` files, expose API keys in frontend code, or publish secrets in screenshots, logs, or public repositories. API credentials should remain on the backend.

---

## 🎮 8. Demo Instructions

SceneShift includes an offline demonstration mode.

1. Start the frontend.
2. Open the application in your browser.
3. Click **Explore Demo** on the landing page or select Demo from the top navigation.
4. Explore the bundled café photograph.
5. Select any of the eight interactive objects.
6. Start object conversations or explore the entire scene.
7. Generate stories using the five available genres.

Demo responses are explicitly labeled:

**Demo Mode · Pre-generated Examples**

No API key or internet connection is required for the bundled offline demonstration.

When an AI API key is configured, the application also provides an option to analyze the sample photograph using live AI.

For a demonstration walkthrough, see [`DEMO_GUIDE.md`](./DEMO_GUIDE.md).

---

## 🧪 9. Testing

SceneShift includes automated backend and frontend tests.

### Backend Tests

From the project root:

```powershell
.\backend\.venv\Scripts\pytest.exe tests\backend\test_api.py -v
```

### Frontend Tests

From the frontend directory:

```powershell
npm.cmd test -- --run
```

### Production Build

```powershell
npm.cmd run build
```

Automated tests cover application behavior including:

- Image validation.
- AI response handling.
- JSON extraction.
- Schema validation.
- Object conversations.
- Scene conversations.
- Story generation.
- Offline demo functionality.

Mocked tests verify application behavior without requiring live AI requests. Live provider integration should be tested separately.

---

## 🔐 10. Privacy and Security

SceneShift is designed with privacy-conscious image handling.

- API keys are stored on the backend.
- Images are processed through the backend for live AI analysis.
- Temporary image files are cleaned up after processing.
- Image and conversation data are held in browser session memory rather than persistent application storage.
- API keys and image contents should never appear in application logs.

Uploaded photographs are sent to the configured AI provider when live analysis is requested. Users should review that provider's data-handling policies before uploading sensitive photographs.

---

## 🩺 11. Troubleshooting

| Issue | Possible Solution |
|---|---|
| PowerShell blocks npm execution | Use `npm.cmd` instead of `npm`. |
| Frontend shows backend offline | Start Uvicorn on port 8000 and check the backend health endpoint. |
| No AI API key is configured | Configure `backend/.env` and restart the backend, or use Explore Demo. |
| AI analysis fails | Check API credentials, model availability, network connection, and provider configuration. |
| Microphone is unsupported | Use Chrome or Microsoft Edge for browser speech recognition. |
| Object hotspots are slightly misaligned | Vision models estimate bounding-box coordinates; retry analysis. |
| Frontend cannot connect to backend | Verify the backend URL and CORS configuration. |

---

## ⚙️ 12. Current Development Status

SceneShift is an actively developing software project.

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

The application includes automated backend and frontend tests and has demonstrated live Gemini scene analysis. Further testing is focused on inference latency, reliability, object localization, and end-to-end browser behavior.

---

## ⚠️ 13. Known Limitations

- **Vision-based object localization:** General-purpose vision models estimate normalized bounding boxes, but dense or overlapping objects can occasionally produce inaccurate coordinates.
- **Browser speech recognition:** Speech recognition availability varies by browser. Text interaction provides a fallback.
- **Session-only storage:** Uploaded photographs and conversations remain in browser session memory and reset on refresh.
- **AI inference latency:** Live scene analysis and conversation responses depend on the selected AI provider, network conditions, and model performance.
- **External AI dependency:** Live AI functionality requires a valid API key and access to the configured provider.

---

## 🗺️ 14. Future Roadmap

- [ ] Improve live vision-analysis speed and reliability.
- [ ] Improve object localization accuracy.
- [ ] Expand contextual scene reasoning.
- [ ] Improve object-to-object relationship understanding.
- [ ] Support additional AI vision providers.
- [ ] Introduce persistent user-created scenes.
- [ ] Add scene collections and sharing.
- [ ] Explore video-based interactive environments.
- [ ] Develop richer multimodal interactions.

---

## 🎯 15. Project Vision

A photograph should be more than a frozen moment.

It should be something you can explore, question, understand, and experience.

SceneShift aims to bridge the gap between visual perception and interactive intelligence, making the world inside every photograph feel alive.

**See beyond the photograph. Talk to your world.**

---

## 👩‍💻 Development

Built as an independent AI-powered software project exploring the possibilities of:

- Multimodal Artificial Intelligence
- Computer Vision
- Conversational AI
- Interactive Digital Experiences
- Human-AI Interaction

## 📄 License

License: To be determined.

---

**SceneShift — Living Photographs.**