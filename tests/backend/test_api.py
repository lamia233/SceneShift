import io
import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

BACKEND_DIR = Path(__file__).resolve().parents[2] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.routes.api import get_ai_client  # noqa: E402
from app.services.ai_provider import AIProviderError  # noqa: E402
from app.services.json_parser import parse_scene_analysis  # noqa: E402
from app.services.rate_limit import rate_limiter  # noqa: E402


def make_test_jpeg(width: int = 320, height: int = 240) -> bytes:
    img = Image.new("RGB", (width, height), color=(40, 80, 120))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


class FakeAIClient:
    def __init__(self, vision_output: str = "", chat_output: str = "", should_fail: bool = False):
        self.vision_output = vision_output
        self.chat_output = chat_output
        self.should_fail = should_fail

    async def complete_vision_json(self, **kwargs):
        if self.should_fail:
            raise AIProviderError("Simulated upstream failure", status_code=502)
        return self.vision_output

    async def complete_chat(self, **kwargs):
        if self.should_fail:
            raise AIProviderError("Simulated upstream failure", status_code=502)
        return self.chat_output


@pytest.fixture(autouse=True)
def reset_state():
    rate_limiter.reset()
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def test_health_endpoint():
    client = TestClient(app)
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "ai_configured" in body
    assert "provider" in body


def test_analyze_rejects_unsupported_format():
    client = TestClient(app)
    res = client.post(
        "/api/analyze",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert res.status_code == 400
    assert "Unsupported" in res.json()["detail"]


def test_analyze_rejects_corrupt_image_bytes():
    client = TestClient(app)
    res = client.post(
        "/api/analyze",
        files={"file": ("broken.jpg", b"not-a-real-jpeg", "image/jpeg")},
    )
    assert res.status_code == 400
    assert "valid image" in res.json()["detail"]


def test_analyze_success_with_valid_ai_json():
    sample_json = json.dumps(
        {
            "scene_description": "A cozy study desk with a warm lamp and notebook.",
            "atmosphere": "Quiet evening focus",
            "objects": [
                {
                    "id": "obj_001",
                    "name": "Desk Lamp",
                    "category": "lighting",
                    "short_description": "A brass desk lamp illuminating the workspace.",
                    "detailed_description": "A curved brass lamp on the left side of the desk.",
                    "approximate_location": "left side of desk",
                    "position": {"x": 0.1, "y": 0.2, "width": 0.25, "height": 0.4},
                    "confidence": 0.94,
                    "interesting_facts": ["Warm LED bulbs reduce evening eye strain."],
                    "personality": "Bright and encouraging",
                    "opening_line": "Ready to shed some light on your project?",
                }
            ],
        }
    )
    app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(vision_output=sample_json)
    client = TestClient(app)
    res = client.post(
        "/api/analyze",
        files={"file": ("desk.jpg", make_test_jpeg(400, 300), "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["mode"] == "live"
    assert body["image_width"] == 400
    assert body["image_height"] == 300
    assert len(body["objects"]) == 1
    assert body["objects"][0]["name"] == "Desk Lamp"
    assert 0.0 <= body["objects"][0]["position"]["x"] <= 1.0


def test_analyze_handles_malformed_ai_json():
    app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(vision_output="not valid json at all")
    client = TestClient(app)
    res = client.post(
        "/api/analyze",
        files={"file": ("desk.jpg", make_test_jpeg(), "image/jpeg")},
    )
    assert res.status_code == 502
    assert "invalid scene structure" in res.json()["detail"].lower()


def test_json_parser_handles_fenced_json_and_percentage_coords():
    fenced = """```json
    {
      "scene_description": "A sunlit room.",
      "objects": [
        {
          "name": "Chair",
          "short_description": "Wooden chair.",
          "position": {"x": 20, "y": 50, "width": 30, "height": 40}
        }
      ]
    }
    ```"""
    desc, _, objs = parse_scene_analysis(fenced)
    assert desc == "A sunlit room."
    assert len(objs) == 1
    assert objs[0].position.x == pytest.approx(0.2, abs=0.001)
    assert objs[0].position.width == pytest.approx(0.3, abs=0.001)


def test_object_chat_live_and_fallback():
    sample_obj = {
        "id": "obj_001",
        "name": "Espresso Machine",
        "category": "appliance",
        "short_description": "Commercial espresso machine.",
        "detailed_description": "Stainless steel machine on the bar.",
        "approximate_location": "center counter",
        "position": {"x": 0.3, "y": 0.4, "width": 0.2, "height": 0.2},
        "interesting_facts": ["Brews at 9 bars of pressure."],
        "personality": "Energetic barista",
        "opening_line": "Hello!",
    }

    app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(
        chat_output="I brew espresso by pushing hot water through finely ground beans at 9 bars."
    )
    client = TestClient(app)
    res = client.post(
        "/api/chat/object",
        json={
            "scene_description": "A modern café.",
            "object": sample_obj,
            "all_objects": [sample_obj],
            "history": [],
            "message": "How do you work?",
        },
    )
    assert res.status_code == 200
    assert res.json()["mode"] == "live"
    assert "9 bars" in res.json()["reply"]

    # Now test graceful fallback on upstream error
    app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(should_fail=True)
    res_fb = client.post(
        "/api/chat/object",
        json={
            "scene_description": "A modern café.",
            "object": sample_obj,
            "all_objects": [sample_obj],
            "history": [],
            "message": "How do you work?",
        },
    )
    assert res_fb.status_code == 200
    assert res_fb.json()["mode"] == "fallback"
    assert res_fb.json()["warning"]


def test_scene_chat_and_story_endpoints():
    sample_obj = {
        "id": "obj_001",
        "name": "Coffee Machine",
        "category": "appliance",
        "short_description": "Coffee machine on the counter.",
        "detailed_description": "Brews coffee.",
        "approximate_location": "counter",
        "position": {"x": 0.3, "y": 0.4, "width": 0.2, "height": 0.2},
        "interesting_facts": ["Uses pressurized hot water."],
        "personality": "Friendly",
        "opening_line": "Hi!",
    }
    client = TestClient(app)

    app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(
        chat_output="This is a warm café anchored by the coffee machine."
    )
    res_scene = client.post(
        "/api/chat/scene",
        json={
            "scene_description": "A cozy café.",
            "atmosphere": "Warm",
            "objects": [sample_obj],
            "history": [],
            "message": "Describe this place.",
        },
    )
    assert res_scene.status_code == 200
    assert res_scene.json()["mode"] == "live"

    story_json = json.dumps(
        {
            "title": "Steam at Sunrise",
            "story": "Early one morning, [[obj_001|Coffee Machine]] hummed softly to welcome the day.",
            "referenced_object_ids": ["obj_001"],
        }
    )
    app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(chat_output=story_json)
    res_story = client.post(
        "/api/story",
        json={
            "scene_description": "A cozy café.",
            "atmosphere": "Warm",
            "objects": [sample_obj],
            "style": "funny",
        },
    )
    assert res_story.status_code == 200
    body = res_story.json()
    assert body["title"] == "Steam at Sunrise"
    assert "obj_001" in body["referenced_object_ids"]


def test_ai_provider_timeout_configuration_applied():
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    settings = Settings(ai_provider="gemini", ai_api_key="test-secret-key", ai_model="gemini-2.0-flash", ai_timeout_seconds=180)
    client = AIProviderClient(settings)
    timeout = client.build_timeout()
    assert timeout.read == 180.0
    assert timeout.connect == 15.0
    assert timeout.write == 30.0
    assert timeout.pool == 15.0


def test_gemini_uses_header_not_query_key_and_bounds_tokens(monkeypatch):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    captured = {}

    async def fake_post(self, url, headers=None, json=None):
        captured["url"] = url
        captured["headers"] = headers
        captured["json"] = json
        return httpx.Response(
            200,
            json={"candidates": [{"content": {"parts": [{"text": '{"scene_description":"ok","objects":[]}'}]}}]},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    settings = Settings(ai_provider="gemini", ai_api_key="super-secret-gemini-key", ai_model="gemini-2.0-flash", ai_timeout_seconds=180)
    client = AIProviderClient(settings)
    out = asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))

    assert "scene_description" in out
    assert "key=" not in captured["url"]
    assert captured["url"].endswith("/models/gemini-2.0-flash:generateContent")
    assert captured["headers"]["x-goog-api-key"] == "super-secret-gemini-key"
    assert captured["json"]["generationConfig"]["maxOutputTokens"] == 4096
    assert "responseSchema" in captured["json"]["generationConfig"]
    assert "thinkingConfig" not in captured["json"]["generationConfig"]


def test_gemini_thinking_budget_applied_for_thinking_models_only(monkeypatch):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    seen_configs: dict[str, dict] = {}

    async def fake_post(self, url, headers=None, json=None):
        seen_configs[url] = json["generationConfig"]
        return httpx.Response(
            200,
            json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": '{"scene_description":"ok","objects":[]}'}]}}]},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)

    for model in ("gemini-3.8-flash", "gemini-3.5-flash-lite"):
        client = AIProviderClient(Settings(ai_provider="gemini", ai_api_key="test-key", ai_model=model, ai_timeout_seconds=60))
        asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))

    flash_cfg = next(v for k, v in seen_configs.items() if "gemini-3.8-flash" in k)
    lite_cfg = next(v for k, v in seen_configs.items() if "gemini-3.5-flash-lite" in k)
    assert flash_cfg["thinkingConfig"] == {"thinkingBudget": 0}
    assert "thinkingConfig" not in lite_cfg


def test_ai_provider_handles_read_timeout_and_logs_without_secrets(monkeypatch, caplog):
    import asyncio
    import logging
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient, AIProviderError

    async def fake_post(self, url, headers=None, json=None):
        raise httpx.ReadTimeout("timed out", request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    settings = Settings(
        ai_provider="gemini",
        ai_api_key="super-secret-gemini-key",
        ai_model="gemini-2.0-flash",
        ai_fallback_model="",
        ai_timeout_seconds=180,
    )
    client = AIProviderClient(settings)

    with caplog.at_level(logging.INFO, logger="sceneshift.ai"):
        with pytest.raises(AIProviderError) as exc_info:
            asyncio.run(client.complete_vision_json("sys", "usr", "BASE64_IMAGE_PAYLOAD_SECRET", "image/jpeg"))

    assert exc_info.value.status_code == 504
    assert "180s" in exc_info.value.message
    assert "gemini-2.0-flash" in exc_info.value.message
    joined_logs = "\n".join(caplog.messages)
    assert "timed out" in joined_logs.lower()
    assert "super-secret-gemini-key" not in joined_logs
    assert "BASE64_IMAGE_PAYLOAD_SECRET" not in joined_logs


@pytest.mark.parametrize(
    ("http_status", "body", "expected_status"),
    [
        (400, {"error": {"status": "INVALID_ARGUMENT", "message": "API key not valid.", "details": [{"reason": "API_KEY_INVALID"}]}}, 401),
        (429, {"error": {"status": "RESOURCE_EXHAUSTED", "message": "Quota exceeded."}}, 429),
        (404, {"error": {"status": "NOT_FOUND", "message": "models/gemini-3.8-flash is not found"}}, 404),
        (500, {"error": {"status": "INTERNAL", "message": "Internal error"}}, 502),
    ],
)
def test_ai_provider_error_classification(monkeypatch, http_status, body, expected_status):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient, AIProviderError

    async def fake_post(self, url, headers=None, json=None):
        return httpx.Response(http_status, json=body, request=httpx.Request("POST", url))

    async def fake_sleep(_delay):
        return None

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)
    settings = Settings(ai_provider="gemini", ai_api_key="test-key", ai_model="gemini-3.8-flash", ai_timeout_seconds=180)
    client = AIProviderClient(settings)

    with pytest.raises(AIProviderError) as exc_info:
        asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))

    assert exc_info.value.status_code == expected_status


def test_parse_valid_gemini_json_and_ignore_thought_parts():
    from app.services.ai_provider import AIProviderClient
    from app.services.json_parser import parse_scene_analysis

    raw_gemini_response = {
        "candidates": [
            {
                "finishReason": "STOP",
                "content": {
                    "parts": [
                        {"thought": True, "text": "Let me think about the {objects} in this photo..."},
                        {
                            "text": json.dumps(
                                {
                                    "scene_description": "A cozy study desk by a sunlit window.",
                                    "atmosphere": "Warm morning light",
                                    "objects": [
                                        {
                                            "id": "obj_001",
                                            "name": "Ceramic Mug",
                                            "category": "tableware",
                                            "short_description": "A speckled ceramic mug resting on a coaster.",
                                            "detailed_description": "A matte stoneware mug sitting to the right of the keyboard.",
                                            "approximate_location": "center-right on desk",
                                            "position": {"x": 0.62, "y": 0.55, "width": 0.12, "height": 0.18},
                                            "confidence": 0.94,
                                            "interesting_facts": ["Stoneware retains heat well."],
                                            "personality": "Warm and steady",
                                            "opening_line": "Ready for another sip?",
                                            "suggested_questions": ["What are you made of?"],
                                        }
                                    ],
                                }
                            )
                        },
                    ]
                },
            }
        ],
        "usageMetadata": {"promptTokenCount": 512, "candidatesTokenCount": 240},
    }

    extracted = AIProviderClient._extract_gemini_text(raw_gemini_response)
    desc, atmo, objects = parse_scene_analysis(extracted)
    assert desc == "A cozy study desk by a sunlit window."
    assert atmo == "Warm morning light"
    assert len(objects) == 1
    assert objects[0].name == "Ceramic Mug"
    assert objects[0].position.x == 0.62


def test_parse_json_inside_markdown_fences():
    from app.services.json_parser import parse_scene_analysis

    raw = """```json
{
  "scene_description": "A wooden table with a brass lamp.",
  "atmosphere": "Soft evening glow",
  "objects": [
    {
      "id": "obj_lamp",
      "name": "Brass Lamp",
      "short_description": "A vintage desk lamp.",
      "position": {"x": 0.2, "y": 0.15, "width": 0.22, "height": 0.45}
    }
  ]
}
```"""
    desc, _, objects = parse_scene_analysis(raw)
    assert "brass lamp" in desc.lower()
    assert len(objects) == 1
    assert objects[0].id == "obj_lamp"


def test_parse_json_with_extra_explanatory_text():
    from app.services.json_parser import parse_scene_analysis

    raw = (
        "Here is the structured scene analysis you requested:\n\n"
        '{"scene_description": "A quiet park bench under maple trees.", "atmosphere": "Crisp autumn", '
        '"objects": [{"id": "obj_1", "name": "Park Bench", "short_description": "A slatted wooden bench.", '
        '"position": {"x": 0.15, "y": 0.5, "width": 0.5, "height": 0.3}}]}\n\n'
        "Let me know if you need more detail!"
    )
    desc, _, objects = parse_scene_analysis(raw)
    assert "park bench" in desc.lower()
    assert len(objects) == 1
    assert objects[0].name == "Park Bench"


def test_parse_json_with_escaped_quotes_and_newlines():
    from app.services.json_parser import parse_scene_analysis

    raw = (
        '{"scene_description": "A bookshelf with a sign reading \\"Read More\\".", '
        '"atmosphere": "Quiet library\\nwith warm light", '
        '"objects": [{"id": "obj_book", "name": "Hardcover \\"Atlas\\"", '
        '"short_description": "A thick blue book titled \\"World Atlas\\".", '
        '"opening_line": "Open me up!\\nThere are maps inside.", '
        '"position": {"x": 0.3, "y": 0.2, "width": 0.15, "height": 0.25}}]}'
    )
    desc, atmo, objects = parse_scene_analysis(raw)
    assert '"Read More"' in desc
    assert "\n" in atmo
    assert objects[0].name == 'Hardcover "Atlas"'
    assert "\n" in objects[0].opening_line


@pytest.mark.parametrize(
    "payload",
    [
        '{"atmosphere": "Bright", "objects": [{"id": "1", "name": "Chair", "position": {"x": 0.1, "y": 0.1, "width": 0.2, "height": 0.2}}]}',
        '{"scene_description": "A room.", "objects": []}',
        '{"scene_description": "A room."}',
    ],
)
def test_parse_missing_required_fields_raises(payload):
    from app.services.json_parser import parse_scene_analysis

    with pytest.raises(ValueError):
        parse_scene_analysis(payload)


@pytest.mark.parametrize(
    "bad_pos",
    [
        {"x": -0.1, "y": 0.2, "width": 0.2, "height": 0.2},
        {"x": 0.2, "y": 0.2, "width": 0.0, "height": 0.2},
        {"x": "left", "y": 0.2, "width": 0.2, "height": 0.2},
        {"x": 0.2, "y": 0.2, "width": 150.0, "height": 0.2},
        {"x": 0.2, "y": 0.2},
    ],
)
def test_parse_invalid_coordinates_rejected(bad_pos):
    from app.services.json_parser import parse_scene_analysis

    raw = json.dumps(
        {
            "scene_description": "A room with one item.",
            "objects": [{"id": "obj_1", "name": "Chair", "short_description": "A chair.", "position": bad_pos}],
        }
    )
    with pytest.raises(ValueError, match="invalid coordinates"):
        parse_scene_analysis(raw)


def test_parse_truncated_json_and_gemini_max_tokens():
    from app.services.ai_provider import AIProviderClient, AIProviderError
    from app.services.json_parser import parse_scene_analysis

    truncated = '{"scene_description": "A sunlit desk", "objects": [{"id": "obj_1", "name": "Laptop", "position": {"x": 0.2'
    with pytest.raises(ValueError, match="truncated"):
        parse_scene_analysis(truncated)

    max_tokens_response = {
        "candidates": [
            {
                "finishReason": "MAX_TOKENS",
                "content": {"parts": [{"text": truncated}]},
            }
        ]
    }
    with pytest.raises(AIProviderError, match="MAX_TOKENS"):
        AIProviderClient._extract_gemini_text(max_tokens_response)


def test_parse_malformed_json_raises():
    from app.services.json_parser import parse_scene_analysis

    malformed = '{"scene_description": "A cafe" "objects": [{"id": "obj_1"}]}'
    with pytest.raises(ValueError, match="malformed JSON"):
        parse_scene_analysis(malformed)


@pytest.mark.parametrize(
    "empty_response",
    [
        {},
        {"candidates": []},
        {"candidates": [{"finishReason": "STOP", "content": {"parts": []}}]},
        {"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": "   "}]}}]},
    ],
)
def test_empty_gemini_response_raises(empty_response):
    from app.services.ai_provider import AIProviderClient, AIProviderError

    with pytest.raises(AIProviderError) as exc_info:
        AIProviderClient._extract_gemini_text(empty_response)
    assert exc_info.value.status_code == 502


def test_retry_succeeds_after_transient_503_with_exponential_backoff(monkeypatch, caplog):
    import asyncio
    import logging
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    calls = {"count": 0}
    sleeps: list[float] = []

    async def fake_post(self, url, headers=None, json=None):
        calls["count"] += 1
        req = httpx.Request("POST", url)
        if calls["count"] < 3:
            return httpx.Response(503, json={"error": {"status": "UNAVAILABLE", "message": "High demand"}}, request=req)
        return httpx.Response(
            200,
            json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": '{"scene_description":"ok","objects":[]}'}]}}]},
            request=req,
        )

    async def fake_sleep(delay):
        sleeps.append(delay)

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)

    settings = Settings(ai_provider="gemini", ai_api_key="secret-retry-key", ai_model="gemini-3.5-flash-lite", ai_timeout_seconds=60)
    client = AIProviderClient(settings)

    with caplog.at_level(logging.INFO, logger="sceneshift.ai"):
        result = asyncio.run(client.complete_vision_json("sys", "usr", "SECRET_IMG_B64", "image/jpeg"))

    assert "scene_description" in result
    assert calls["count"] == 3
    assert len(sleeps) == 2
    assert 2.0 <= sleeps[0] <= 2.5
    assert 4.0 <= sleeps[1] <= 5.0
    joined_logs = "\n".join(caplog.messages)
    assert "attempt 1/3" in joined_logs
    assert "attempt 3/3" in joined_logs
    assert "secret-retry-key" not in joined_logs
    assert "SECRET_IMG_B64" not in joined_logs


def test_retry_exhausted_on_503_raises_after_three_attempts(monkeypatch):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient, AIProviderError

    calls = {"count": 0}
    sleeps: list[float] = []

    async def fake_post(self, url, headers=None, json=None):
        calls["count"] += 1
        return httpx.Response(
            503,
            json={"error": {"status": "UNAVAILABLE", "message": "Overloaded"}},
            request=httpx.Request("POST", url),
        )

    async def fake_sleep(delay):
        sleeps.append(delay)

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)

    client = AIProviderClient(
        Settings(
            ai_provider="gemini",
            ai_api_key="test-key",
            ai_model="gemini-3.5-flash-lite",
            ai_fallback_model="",
            ai_timeout_seconds=60,
        )
    )
    with pytest.raises(AIProviderError) as exc_info:
        asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))

    assert exc_info.value.status_code == 503
    assert "3 attempts" in exc_info.value.message
    assert calls["count"] == 3
    assert len(sleeps) == 2


@pytest.mark.parametrize(
    ("http_status", "body", "expected_status"),
    [
        (400, {"error": {"status": "INVALID_ARGUMENT", "message": "Bad payload"}}, 502),
        (401, {"error": {"status": "UNAUTHENTICATED", "message": "Invalid key"}}, 401),
        (403, {"error": {"status": "PERMISSION_DENIED", "message": "Forbidden"}}, 401),
        (404, {"error": {"status": "NOT_FOUND", "message": "Model not found"}}, 404),
    ],
)
def test_non_retryable_errors_do_not_retry(monkeypatch, http_status, body, expected_status):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient, AIProviderError

    calls = {"count": 0}
    sleeps: list[float] = []

    async def fake_post(self, url, headers=None, json=None):
        calls["count"] += 1
        return httpx.Response(http_status, json=body, request=httpx.Request("POST", url))

    async def fake_sleep(delay):
        sleeps.append(delay)

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)

    client = AIProviderClient(Settings(ai_provider="gemini", ai_api_key="test-key", ai_model="gemini-3.5-flash-lite", ai_timeout_seconds=60))
    with pytest.raises(AIProviderError) as exc_info:
        asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))

    assert exc_info.value.status_code == expected_status
    assert calls["count"] == 1
    assert sleeps == []


def test_retry_respects_retry_after_header(monkeypatch):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    calls = {"count": 0}
    sleeps: list[float] = []

    async def fake_post(self, url, headers=None, json=None):
        calls["count"] += 1
        req = httpx.Request("POST", url)
        if calls["count"] == 1:
            return httpx.Response(
                429,
                headers={"Retry-After": "7"},
                json={"error": {"status": "RESOURCE_EXHAUSTED", "message": "Rate limited"}},
                request=req,
            )
        return httpx.Response(
            200,
            json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": '{"scene_description":"ok","objects":[]}'}]}}]},
            request=req,
        )

    async def fake_sleep(delay):
        sleeps.append(delay)

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)

    client = AIProviderClient(Settings(ai_provider="gemini", ai_api_key="test-key", ai_model="gemini-3.5-flash-lite", ai_timeout_seconds=60))
    result = asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))

    assert "scene_description" in result
    assert calls["count"] == 2
    assert len(sleeps) == 1
    assert 7.0 <= sleeps[0] <= 7.5


def test_gemini_503_overload_falls_back_to_alternate_model(monkeypatch):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    seen_urls: list[str] = []

    async def fake_post(self, url, headers=None, json=None):
        seen_urls.append(url)
        req = httpx.Request("POST", url)
        if "gemini-3.5-flash-lite" in url:
            return httpx.Response(503, json={"error": {"status": "UNAVAILABLE", "message": "Overloaded"}}, request=req)
        assert json["generationConfig"]["thinkingConfig"] == {"thinkingBudget": 0}
        return httpx.Response(
            200,
            json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": '{"scene_description":"fallback ok","objects":[]}'}]}}]},
            request=req,
        )

    async def fake_sleep(_delay):
        return None

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)

    client = AIProviderClient(
        Settings(
            ai_provider="gemini",
            ai_api_key="test-key",
            ai_model="gemini-3.5-flash-lite",
            ai_fallback_model="gemini-3.8-flash",
            ai_timeout_seconds=60,
        )
    )
    result = asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))
    assert "fallback ok" in result
    assert len(seen_urls) == 4
    assert all("gemini-3.5-flash-lite" in u for u in seen_urls[:3])
    assert "gemini-3.8-flash" in seen_urls[3]


def test_cors_allows_alternate_localhost_ports_on_503():
    class Failing503Client:
        async def complete_vision_json(self, **kwargs):
            raise AIProviderError("gemini service is temporarily overloaded (503).", status_code=503)

    app.dependency_overrides[get_ai_client] = lambda: Failing503Client()
    client = TestClient(app)
    res = client.post(
        "/api/analyze",
        headers={"Origin": "http://127.0.0.1:5174"},
        files={"file": ("desk.jpg", make_test_jpeg(), "image/jpeg")},
    )
    assert res.status_code == 503
    assert res.headers.get("access-control-allow-origin") == "http://127.0.0.1:5174"
    assert "503" in res.json()["detail"]


def test_settings_loads_root_env_and_backend_env_override(tmp_path, monkeypatch):
    from app.config.settings import Settings

    for key in ("AI_PROVIDER", "AI_API_KEY", "AI_MODEL"):
        monkeypatch.delenv(key, raising=False)

    root_env = tmp_path / ".env"
    backend_dir = tmp_path / "backend"
    backend_dir.mkdir()
    backend_env = backend_dir / ".env"

    root_env.write_text(
        "AI_PROVIDER=gemini\nAI_API_KEY=root-key-123\nAI_MODEL=gemini-3.5-flash-lite\n",
        encoding="utf-8",
    )

    loaded_from_root = Settings(_env_file=(str(root_env), str(backend_env)))
    assert loaded_from_root.is_ai_configured is True
    assert loaded_from_root.ai_provider == "gemini"
    assert loaded_from_root.ai_api_key == "root-key-123"
    assert loaded_from_root.resolved_model == "gemini-3.5-flash-lite"

    backend_env.write_text("AI_API_KEY=backend-override-456\n", encoding="utf-8")
    loaded_with_override = Settings(_env_file=(str(root_env), str(backend_env)))
    assert loaded_with_override.ai_provider == "gemini"
    assert loaded_with_override.ai_api_key == "backend-override-456"


def test_parse_gemini_0_to_1000_coordinates_normalized_consistently():
    from app.services.json_parser import parse_scene_analysis

    raw = json.dumps(
        {
            "scene_description": "A cozy study desk with a laptop and lamp.",
            "atmosphere": "Warm evening glow",
            "objects": [
                {
                    "id": "obj_laptop",
                    "name": "Laptop",
                    "short_description": "Open laptop showing code.",
                    "position": {"x": 410, "y": 150, "width": 220, "height": 300},
                },
                {
                    "id": "obj_cat_lamp",
                    "name": "Cat Lamp",
                    "short_description": "Small glowing cat lamp on books.",
                    "position": {"x": 60, "y": 80, "width": 90, "height": 95},
                },
            ],
        }
    )
    _, _, objects = parse_scene_analysis(raw)
    assert len(objects) == 2
    assert objects[0].position.x == pytest.approx(0.41)
    assert objects[0].position.y == pytest.approx(0.15)
    assert objects[0].position.width == pytest.approx(0.22)
    assert objects[0].position.height == pytest.approx(0.30)
    # Small object in same scene must also be scaled by 1000 (not 100)
    assert objects[1].position.x == pytest.approx(0.06)
    assert objects[1].position.y == pytest.approx(0.08)
    assert objects[1].position.width == pytest.approx(0.09)
    assert objects[1].position.height == pytest.approx(0.095)


def test_gemini_503_walks_fast_fallback_chain(monkeypatch):
    import asyncio
    import httpx
    from app.config.settings import Settings
    from app.services.ai_provider import AIProviderClient

    seen_urls: list[str] = []

    async def fake_post(self, url, headers=None, json=None):
        seen_urls.append(url)
        req = httpx.Request("POST", url)
        if "gemini-2.5-flash-lite" in url:
            assert "thinkingConfig" not in json["generationConfig"]
            return httpx.Response(
                200,
                json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": '{"scene_description":"2.5 lite ok","objects":[]}'}]}}]},
                request=req,
            )
        return httpx.Response(503, json={"error": {"status": "UNAVAILABLE", "message": "Overloaded"}}, request=req)

    async def fake_sleep(_delay):
        return None

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    monkeypatch.setattr(asyncio, "sleep", fake_sleep)

    client = AIProviderClient(
        Settings(
            ai_provider="gemini",
            ai_api_key="test-key",
            ai_model="gemini-3.5-flash-lite",
            ai_fallback_model="gemini-3.1-flash-lite,gemini-2.5-flash-lite",
            ai_timeout_seconds=55,
        )
    )
    result = asyncio.run(client.complete_vision_json("sys", "usr", "AAAA", "image/jpeg"))
    assert "2.5 lite ok" in result
    assert len(seen_urls) == 5
    assert all("gemini-3.5-flash-lite" in u for u in seen_urls[:3])
    assert "gemini-3.1-flash-lite" in seen_urls[3]
    assert "gemini-2.5-flash-lite" in seen_urls[4]
