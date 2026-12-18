import {
  BackendHealth,
  ChatMessage,
  DetectedObject,
  SceneAnalysis,
  StoryResult,
  StoryStyle,
} from '../types/scene';

const rawApiBase = import.meta.env.VITE_API_BASE_URL;
const API_BASE = (
  rawApiBase !== undefined && rawApiBase !== ''
    ? rawApiBase
    : import.meta.env.DEV
      ? 'http://127.0.0.1:8000'
      : ''
).replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === 'string') return data.detail;
    if (typeof data?.message === 'string') return data.message;
  } catch {
    // ignore
  }
  return `Request failed with status ${res.status}`;
}

export async function fetchHealth(): Promise<BackendHealth> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) {
      throw new Error('Unhealthy');
    }
    return await res.json();
  } catch {
    return {
      status: 'offline',
      ai_configured: false,
      provider: 'none',
      model: 'offline',
      max_image_size_mb: 10,
    };
  }
}

export async function analyzePhotograph(file: File): Promise<SceneAnalysis> {
  const formData = new FormData();
  formData.append('file', file);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/analyze`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new ApiError(
      'Cannot reach the SceneShift backend API. Make sure the FastAPI server is running, or try Explore Demo.',
      0
    );
  }

  if (!res.ok) {
    throw new ApiError(await parseError(res), res.status);
  }
  return await res.json();
}

export async function sendObjectChat(params: {
  sceneDescription: string;
  object: DetectedObject;
  allObjects: DetectedObject[];
  history: ChatMessage[];
  message: string;
  imageDataUrl?: string | null;
}): Promise<{ reply: string; mode: 'live' | 'fallback'; warning?: string | null }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/chat/object`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scene_description: params.sceneDescription,
        object: params.object,
        all_objects: params.allObjects,
        history: params.history.map((m) => ({ role: m.role, content: m.content })),
        message: params.message,
        image_data_url: params.imageDataUrl ?? null,
      }),
    });
  } catch {
    throw new ApiError('Could not connect to the backend for object conversation.', 0);
  }

  if (!res.ok) {
    throw new ApiError(await parseError(res), res.status);
  }
  return await res.json();
}

export async function sendSceneChat(params: {
  sceneDescription: string;
  atmosphere: string;
  objects: DetectedObject[];
  history: ChatMessage[];
  message: string;
  imageDataUrl?: string | null;
}): Promise<{ reply: string; mode: 'live' | 'fallback'; warning?: string | null }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/chat/scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scene_description: params.sceneDescription,
        atmosphere: params.atmosphere,
        objects: params.objects,
        history: params.history.map((m) => ({ role: m.role, content: m.content })),
        message: params.message,
        image_data_url: params.imageDataUrl ?? null,
      }),
    });
  } catch {
    throw new ApiError('Could not connect to the backend for scene conversation.', 0);
  }

  if (!res.ok) {
    throw new ApiError(await parseError(res), res.status);
  }
  return await res.json();
}

export async function requestStory(params: {
  sceneDescription: string;
  atmosphere: string;
  objects: DetectedObject[];
  style: StoryStyle;
}): Promise<StoryResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/story`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scene_description: params.sceneDescription,
        atmosphere: params.atmosphere,
        objects: params.objects,
        style: params.style,
      }),
    });
  } catch {
    throw new ApiError('Could not connect to the backend for storytelling.', 0);
  }

  if (!res.ok) {
    throw new ApiError(await parseError(res), res.status);
  }
  return await res.json();
}
