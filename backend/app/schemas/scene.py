from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


class BoundingBox(BaseModel):
    x: float = Field(..., ge=0.0, le=1.0, description="Normalized left coordinate (0-1)")
    y: float = Field(..., ge=0.0, le=1.0, description="Normalized top coordinate (0-1)")
    width: float = Field(..., gt=0.0, le=1.0, description="Normalized width (0-1)")
    height: float = Field(..., gt=0.0, le=1.0, description="Normalized height (0-1)")


class DetectedObject(BaseModel):
    id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    category: str = Field(default="object")
    short_description: str = Field(..., min_length=1)
    detailed_description: str = Field(default="")
    approximate_location: str = Field(default="in the scene")
    position: BoundingBox
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    interesting_facts: list[str] = Field(default_factory=list)
    possible_interactions: list[str] = Field(default_factory=list)
    personality: str = Field(default="Curious and observant")
    opening_line: str = Field(default="Hello! Ask me anything about my place in this scene.")
    suggested_questions: list[str] = Field(default_factory=list)


class SceneAnalysisResponse(BaseModel):
    scene_description: str
    atmosphere: str = ""
    objects: list[DetectedObject]
    image_width: int
    image_height: int
    mode: Literal["live", "demo"] = "live"
    provider: Optional[str] = None
    model: Optional[str] = None


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)


class ObjectChatRequest(BaseModel):
    scene_description: str = Field(..., min_length=1, max_length=4000)
    object: DetectedObject
    all_objects: list[DetectedObject] = Field(default_factory=list)
    history: list[ChatMessage] = Field(default_factory=list)
    message: str = Field(..., min_length=1, max_length=2000)
    image_data_url: Optional[str] = None

    @field_validator("history")
    @classmethod
    def cap_history(cls, value: list[ChatMessage]) -> list[ChatMessage]:
        return value[-20:]


class ObjectChatResponse(BaseModel):
    reply: str
    object_id: str
    mode: Literal["live", "fallback"] = "live"
    warning: Optional[str] = None


class SceneChatRequest(BaseModel):
    scene_description: str = Field(..., min_length=1, max_length=4000)
    atmosphere: str = ""
    objects: list[DetectedObject] = Field(default_factory=list)
    history: list[ChatMessage] = Field(default_factory=list)
    message: str = Field(..., min_length=1, max_length=2000)
    image_data_url: Optional[str] = None

    @field_validator("history")
    @classmethod
    def cap_history(cls, value: list[ChatMessage]) -> list[ChatMessage]:
        return value[-20:]


class SceneChatResponse(BaseModel):
    reply: str
    mode: Literal["live", "fallback"] = "live"
    warning: Optional[str] = None


StoryStyle = Literal["funny", "mystery", "adventure", "emotional", "educational"]


class StoryRequest(BaseModel):
    scene_description: str = Field(..., min_length=1, max_length=4000)
    atmosphere: str = ""
    objects: list[DetectedObject] = Field(..., min_length=1)
    style: StoryStyle = "adventure"


class StoryResponse(BaseModel):
    title: str
    style: StoryStyle
    story: str
    referenced_object_ids: list[str]
    mode: Literal["live", "fallback"] = "live"
    warning: Optional[str] = None


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    ai_configured: bool
    provider: str
    model: str
    max_image_size_mb: int


GEMINI_SCENE_RESPONSE_SCHEMA: dict = {
    "type": "OBJECT",
    "required": ["scene_description", "atmosphere", "objects"],
    "properties": {
        "scene_description": {"type": "STRING"},
        "atmosphere": {"type": "STRING"},
        "objects": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "required": [
                    "id",
                    "name",
                    "category",
                    "short_description",
                    "detailed_description",
                    "approximate_location",
                    "position",
                    "interesting_facts",
                    "personality",
                    "opening_line",
                    "suggested_questions",
                ],
                "properties": {
                    "id": {"type": "STRING"},
                    "name": {"type": "STRING"},
                    "category": {"type": "STRING"},
                    "short_description": {"type": "STRING"},
                    "detailed_description": {"type": "STRING"},
                    "approximate_location": {"type": "STRING"},
                    "position": {
                        "type": "OBJECT",
                        "required": ["x", "y", "width", "height"],
                        "properties": {
                            "x": {"type": "NUMBER"},
                            "y": {"type": "NUMBER"},
                            "width": {"type": "NUMBER"},
                            "height": {"type": "NUMBER"},
                        },
                    },
                    "confidence": {"type": "NUMBER"},
                    "interesting_facts": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                    "possible_interactions": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                    "personality": {"type": "STRING"},
                    "opening_line": {"type": "STRING"},
                    "suggested_questions": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                },
            },
        },
    },
}
