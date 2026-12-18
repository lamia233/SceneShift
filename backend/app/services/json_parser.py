import json
import math
import re
from typing import Any

from app.schemas.scene import BoundingBox, DetectedObject, StoryStyle


def _strip_markdown_fences(text: str) -> str:
    """Remove outer ```json ... ``` or ``` ... ``` fences if present."""
    stripped = text.strip()
    fence_match = re.search(
        r"```(?:json)?\s*\n?(.*?)\n?\s*```",
        stripped,
        flags=re.DOTALL | re.IGNORECASE,
    )
    if fence_match:
        return fence_match.group(1).strip()
    # Handle an opening fence with no closing fence (truncated fenced response)
    if re.match(r"^```(?:json)?\s*", stripped, flags=re.IGNORECASE):
        return re.sub(r"^```(?:json)?\s*", "", stripped, flags=re.IGNORECASE).strip()
    return stripped


def _extract_balanced_object(text: str) -> tuple[str, bool]:
    """
    Scan for the first top-level JSON object `{...}` while respecting string literals and escape sequences.
    Returns (candidate_text, is_truncated).
    """
    start = text.find("{")
    if start == -1:
        return "", False

    depth = 0
    in_string = False
    escaped = False

    for idx in range(start, len(text)):
        ch = text[idx]
        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_string = False
            continue

        if ch == '"':
            in_string = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start : idx + 1], False

    # Reached end of text while still inside a string or open braces => truncated JSON
    return text[start:], True


def _escape_raw_newlines_in_strings(text: str) -> str:
    """Escape unescaped literal newlines/tabs inside JSON string literals without touching valid escapes."""
    out: list[str] = []
    in_string = False
    escaped = False

    for ch in text:
        if in_string:
            if escaped:
                out.append(ch)
                escaped = False
            elif ch == "\\":
                out.append(ch)
                escaped = True
            elif ch == '"':
                out.append(ch)
                in_string = False
            elif ch == "\n":
                out.append("\\n")
            elif ch == "\r":
                out.append("\\r")
            elif ch == "\t":
                out.append("\\t")
            else:
                out.append(ch)
        else:
            if ch == '"':
                in_string = True
            out.append(ch)

    return "".join(out)


def _remove_trailing_commas(text: str) -> str:
    return re.sub(r",(\s*[}\]])", r"\1", text)


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Safely extract and parse a complete JSON object from an LLM response."""
    if not raw_text or not isinstance(raw_text, str) or not raw_text.strip():
        raise ValueError("AI returned an empty response.")

    cleaned = _strip_markdown_fences(raw_text)
    if not cleaned:
        raise ValueError("AI returned an empty response.")

    # Fast path: already clean JSON
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
        raise ValueError("AI returned JSON that is not an object.")
    except json.JSONDecodeError:
        pass

    candidate, is_truncated = _extract_balanced_object(cleaned)
    if not candidate:
        raise ValueError("AI response did not contain a valid JSON object.")

    if is_truncated:
        raise ValueError("AI returned truncated JSON before completing the scene structure.")

    # Try strict parse on extracted balanced object, then safe whitespace/trailing-comma cleanup
    for attempt in (
        candidate,
        _remove_trailing_commas(_escape_raw_newlines_in_strings(candidate)),
    ):
        try:
            parsed = json.loads(attempt)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError as exc:
            last_exc = exc

    raise ValueError(f"AI returned malformed JSON: {last_exc.msg}") from last_exc


def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _require_finite_float(raw_pos: dict[str, Any], key: str) -> float:
    if key not in raw_pos or raw_pos[key] is None or isinstance(raw_pos[key], bool):
        raise ValueError(f"Missing or invalid coordinate '{key}'.")
    try:
        num = float(raw_pos[key])
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Non-numeric coordinate '{key}'.") from exc
    if not math.isfinite(num):
        raise ValueError(f"Non-finite coordinate '{key}'.")
    return num


def _detect_scene_coordinate_scale(raw_objects: list[Any]) -> float:
    """Detect whether a scene's objects use 0..1, 0..100, or Gemini's native 0..1000 scale."""
    scene_max = 0.0
    for item in raw_objects:
        if not isinstance(item, dict):
            continue
        pos = item.get("position")
        if not isinstance(pos, dict):
            continue
        for key in ("x", "y", "width", "height"):
            val = pos.get(key)
            if val is None or isinstance(val, bool):
                continue
            try:
                num = float(val)
            except (TypeError, ValueError):
                continue
            if math.isfinite(num) and num > scene_max:
                scene_max = num

    if scene_max <= 1.0:
        return 1.0
    if scene_max <= 100.0:
        return 100.0
    if scene_max <= 1000.0:
        return 1000.0
    return 0.0  # Out of bounds; normalize_bounding_box will raise


def normalize_bounding_box(raw_pos: Any, scale: float | None = None) -> BoundingBox:
    if not isinstance(raw_pos, dict):
        raise ValueError("Object position must be an object with x, y, width, height.")

    x = _require_finite_float(raw_pos, "x")
    y = _require_finite_float(raw_pos, "y")
    w = _require_finite_float(raw_pos, "width")
    h = _require_finite_float(raw_pos, "height")

    if x < 0.0 or y < 0.0 or w <= 0.0 or h <= 0.0:
        raise ValueError("Bounding box coordinates must be non-negative with positive width and height.")

    max_val = max(x, y, w, h)
    if max_val > 1000.0:
        raise ValueError("Bounding box coordinates exceed valid normalized (0..1), percentage (0..100), or 0..1000 bounds.")

    effective_scale = scale
    if effective_scale is None or effective_scale <= 0.0:
        if max_val <= 1.0:
            effective_scale = 1.0
        elif max_val <= 100.0:
            effective_scale = 100.0
        else:
            effective_scale = 1000.0

    # Reject mixed-scale corruption (e.g., width=150 mixed with fractional 0.2 height)
    if effective_scale == 1000.0 and (w < 1.0 or h < 1.0):
        raise ValueError("Bounding box coordinates mix incompatible scales.")

    if effective_scale > 1.0:
        x, y, w, h = x / effective_scale, y / effective_scale, w / effective_scale, h / effective_scale

    if x >= 1.0 or y >= 1.0:
        raise ValueError("Bounding box origin (x, y) must be inside [0, 1).")

    x = _clamp(x, 0.0, 0.96)
    y = _clamp(y, 0.0, 0.96)
    w = _clamp(w, 0.02, 1.0 - x)
    h = _clamp(h, 0.02, 1.0 - y)

    return BoundingBox(
        x=round(x, 4),
        y=round(y, 4),
        width=round(w, 4),
        height=round(h, 4),
    )


def parse_scene_analysis(raw_text: str) -> tuple[str, str, list[DetectedObject]]:
    data = extract_json_object(raw_text)

    scene_description = str(data.get("scene_description") or "").strip()
    if not scene_description:
        raise ValueError("AI response is missing 'scene_description'.")

    atmosphere = str(data.get("atmosphere") or "").strip()
    raw_objects = data.get("objects")
    if not isinstance(raw_objects, list) or not raw_objects:
        raise ValueError("AI response is missing a non-empty 'objects' list.")

    scene_scale = _detect_scene_coordinate_scale(raw_objects)
    seen_ids: set[str] = set()
    validated_objects: list[DetectedObject] = []

    for idx, item in enumerate(raw_objects):
        if not isinstance(item, dict):
            raise ValueError(f"Object at index {idx} is not a JSON object.")
        name = str(item.get("name") or "").strip()
        if not name:
            raise ValueError(f"Object at index {idx} is missing a valid 'name'.")

        raw_id = str(item.get("id") or f"obj_{idx + 1:03d}").strip()
        obj_id = raw_id if raw_id not in seen_ids else f"obj_{idx + 1:03d}"
        seen_ids.add(obj_id)

        try:
            bbox = normalize_bounding_box(item.get("position"), scale=scene_scale)
        except ValueError as exc:
            raise ValueError(f"Object '{name}' has invalid coordinates: {exc}") from exc

        short_desc = str(
            item.get("short_description") or item.get("description") or f"A visible {name.lower()} in the scene."
        ).strip()
        detailed_desc = str(item.get("detailed_description") or short_desc).strip()
        category = str(item.get("category") or "object").strip().lower()
        location = str(item.get("approximate_location") or "visible in the scene").strip()

        raw_conf = item.get("confidence")
        confidence: float | None = None
        if raw_conf is not None and not isinstance(raw_conf, bool):
            try:
                parsed_conf = float(raw_conf)
                if math.isfinite(parsed_conf) and 0.0 <= parsed_conf <= 1.0:
                    confidence = round(parsed_conf, 3)
            except (TypeError, ValueError):
                pass

        raw_facts = item.get("interesting_facts")
        facts = [
            str(f).strip()
            for f in (raw_facts if isinstance(raw_facts, list) else [])
            if str(f).strip()
        ][:4]
        if not facts:
            facts = [f"{name} plays a recognizable role in everyday spaces like this one."]

        raw_interactions = item.get("possible_interactions")
        interactions = [
            str(x).strip()
            for x in (raw_interactions if isinstance(raw_interactions, list) else [])
            if str(x).strip()
        ][:4] or ["Talk to Me", "Tell Me Something Interesting", "Explain How You Work"]

        personality = str(item.get("personality") or f"Friendly, observant {name.lower()}.").strip()
        opening_line = str(
            item.get("opening_line") or f"Hello! I'm the {name.lower()} here. What would you like to know?"
        ).strip()

        raw_questions = item.get("suggested_questions")
        suggested_questions = [
            str(q).strip()
            for q in (raw_questions if isinstance(raw_questions, list) else [])
            if str(q).strip()
        ][:4] or [
            "What is your role in this scene?",
            "Tell me something interesting about objects like you.",
            "Explain how you work.",
        ]

        validated_objects.append(
            DetectedObject.model_validate(
                {
                    "id": obj_id,
                    "name": name,
                    "category": category,
                    "short_description": short_desc,
                    "detailed_description": detailed_desc,
                    "approximate_location": location,
                    "position": bbox,
                    "confidence": confidence,
                    "interesting_facts": facts,
                    "possible_interactions": interactions,
                    "personality": personality,
                    "opening_line": opening_line,
                    "suggested_questions": suggested_questions,
                }
            )
        )

    if not validated_objects:
        raise ValueError("AI could not identify any valid objects with normalized positions in this photograph.")

    return scene_description, atmosphere, validated_objects


def parse_story_response(
    raw_text: str,
    style: StoryStyle,
    objects: list[DetectedObject],
) -> tuple[str, str, list[str]]:
    data = extract_json_object(raw_text)
    title = str(data.get("title") or f"A {style.capitalize()} Tale of This Room").strip()
    story = str(data.get("story") or "").strip()
    if not story:
        raise ValueError("AI returned an empty story.")

    valid_ids = {o.id for o in objects}
    raw_refs = data.get("referenced_object_ids")
    referenced = [
        str(oid)
        for oid in (raw_refs if isinstance(raw_refs, list) else [])
        if str(oid) in valid_ids
    ]

    for match in re.finditer(r"\[\[([^|\]]+)\|([^\]]+)\]\]", story):
        oid = match.group(1).strip()
        if oid in valid_ids and oid not in referenced:
            referenced.append(oid)

    return title, story, referenced
