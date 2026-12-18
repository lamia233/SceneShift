export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedObject {
  id: string;
  name: string;
  category: string;
  short_description: string;
  detailed_description: string;
  approximate_location: string;
  position: BoundingBox;
  confidence?: number | null;
  interesting_facts: string[];
  possible_interactions: string[];
  personality: string;
  opening_line: string;
  suggested_questions: string[];
}

export interface SceneAnalysis {
  scene_description: string;
  atmosphere: string;
  objects: DetectedObject[];
  image_width: number;
  image_height: number;
  mode: 'live' | 'demo';
  provider?: string | null;
  model?: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'live' | 'demo' | 'fallback';
  warning?: string | null;
  timestamp: number;
}

export type StoryStyle = 'funny' | 'mystery' | 'adventure' | 'emotional' | 'educational';

export interface StoryResult {
  title: string;
  style: StoryStyle;
  story: string;
  referenced_object_ids: string[];
  mode: 'live' | 'demo' | 'fallback';
  warning?: string | null;
}

export interface BackendHealth {
  status: 'ok' | 'offline';
  ai_configured: boolean;
  provider: string;
  model: string;
  max_image_size_mb: number;
}

export type AppView = 'landing' | 'upload' | 'analyzing' | 'explorer';
export type ExplorerPanel = 'none' | 'object' | 'scene-chat' | 'story';
