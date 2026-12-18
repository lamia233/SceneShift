from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.config.settings import Settings, get_settings
from app.prompts.templates import (
    SCENE_ANALYSIS_SYSTEM_PROMPT,
    SCENE_ANALYSIS_USER_PROMPT,
    build_object_chat_system_prompt,
    build_scene_chat_system_prompt,
    build_story_prompt,
)
from app.schemas.scene import (
    HealthResponse,
    ObjectChatRequest,
    ObjectChatResponse,
    SceneAnalysisResponse,
    SceneChatRequest,
    SceneChatResponse,
    StoryRequest,
    StoryResponse,
)
from app.services.ai_provider import AIProviderClient, AIProviderError
from app.services.image_utils import validate_and_prepare_image
from app.services.json_parser import parse_scene_analysis, parse_story_response
from app.services.rate_limit import enforce_rate_limit

router = APIRouter(prefix="/api", tags=["sceneshift"])


def get_ai_client(settings: Settings = Depends(get_settings)) -> AIProviderClient:
    return AIProviderClient(settings)


@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        ai_configured=settings.is_ai_configured,
        provider=settings.ai_provider,
        model=settings.resolved_model,
        max_image_size_mb=settings.max_image_size_mb,
    )


@router.post(
    "/analyze",
    response_model=SceneAnalysisResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def analyze_scene(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    ai_client: AIProviderClient = Depends(get_ai_client),
) -> SceneAnalysisResponse:
    prepared = await validate_and_prepare_image(file, max_size_bytes=settings.max_image_size_bytes)

    try:
        raw_output = await ai_client.complete_vision_json(
            system_prompt=SCENE_ANALYSIS_SYSTEM_PROMPT,
            user_prompt=SCENE_ANALYSIS_USER_PROMPT,
            image_base64=prepared.base64_data,
            mime_type=prepared.mime_type,
        )
    except AIProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    try:
        scene_description, atmosphere, objects = parse_scene_analysis(raw_output)
    except ValueError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"The AI returned an invalid scene structure ({exc}). Please retry analysis.",
        ) from exc

    return SceneAnalysisResponse(
        scene_description=scene_description,
        atmosphere=atmosphere,
        objects=objects,
        image_width=prepared.width,
        image_height=prepared.height,
        mode="live",
        provider=settings.ai_provider,
        model=settings.resolved_model,
    )


@router.post(
    "/chat/object",
    response_model=ObjectChatResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def chat_with_object(
    payload: ObjectChatRequest,
    ai_client: AIProviderClient = Depends(get_ai_client),
) -> ObjectChatResponse:
    system_prompt = build_object_chat_system_prompt(
        scene_description=payload.scene_description,
        obj=payload.object,
        all_objects=payload.all_objects,
    )
    try:
        reply = await ai_client.complete_chat(
            system_prompt=system_prompt,
            history=payload.history,
            user_message=payload.message,
            image_data_url=payload.image_data_url,
            expect_json=False,
        )
        return ObjectChatResponse(reply=reply.strip(), object_id=payload.object.id, mode="live")
    except AIProviderError as exc:
        fact = (
            payload.object.interesting_facts[0]
            if payload.object.interesting_facts
            else payload.object.short_description
        )
        fallback_reply = (
            f"(Fallback response — live AI unavailable) I'm the {payload.object.name} "
            f"({payload.object.approximate_location}). {payload.object.short_description} "
            f"Here is a grounded note about me: {fact}"
        )
        return ObjectChatResponse(
            reply=fallback_reply,
            object_id=payload.object.id,
            mode="fallback",
            warning=exc.message,
        )


@router.post(
    "/chat/scene",
    response_model=SceneChatResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def chat_with_scene(
    payload: SceneChatRequest,
    ai_client: AIProviderClient = Depends(get_ai_client),
) -> SceneChatResponse:
    system_prompt = build_scene_chat_system_prompt(
        scene_description=payload.scene_description,
        atmosphere=payload.atmosphere,
        objects=payload.objects,
    )
    try:
        reply = await ai_client.complete_chat(
            system_prompt=system_prompt,
            history=payload.history,
            user_message=payload.message,
            image_data_url=payload.image_data_url,
            expect_json=False,
        )
        return SceneChatResponse(reply=reply.strip(), mode="live")
    except AIProviderError as exc:
        names = ", ".join(o.name for o in payload.objects[:6]) or "the visible elements"
        fallback_reply = (
            f"(Fallback response — live AI unavailable) {payload.scene_description} "
            f"Key visible objects in this scene include: {names}."
        )
        return SceneChatResponse(
            reply=fallback_reply,
            mode="fallback",
            warning=exc.message,
        )


@router.post(
    "/story",
    response_model=StoryResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def generate_story(
    payload: StoryRequest,
    ai_client: AIProviderClient = Depends(get_ai_client),
) -> StoryResponse:
    system_prompt, user_prompt = build_story_prompt(
        scene_description=payload.scene_description,
        atmosphere=payload.atmosphere,
        objects=payload.objects,
        style=payload.style,
    )
    try:
        raw_output = await ai_client.complete_chat(
            system_prompt=system_prompt,
            history=[],
            user_message=user_prompt,
            expect_json=True,
        )
        title, story, referenced_ids = parse_story_response(raw_output, payload.style, payload.objects)
        return StoryResponse(
            title=title,
            style=payload.style,
            story=story,
            referenced_object_ids=referenced_ids,
            mode="live",
        )
    except (AIProviderError, ValueError) as exc:
        featured = payload.objects[:4]
        tokens = [f"[[{o.id}|{o.name}]]" for o in featured]
        cast = ", ".join(tokens[:-1]) + (f", and {tokens[-1]}" if len(tokens) > 1 else tokens[0])
        warning = exc.message if isinstance(exc, AIProviderError) else str(exc)
        fallback_story = (
            f"(Fallback story — live AI unavailable)\n\n"
            f"In an imaginative moment inspired by this scene—{payload.scene_description}—{cast} "
            f"shared a quiet {payload.style} exchange across the room. "
            f"Even in a still photograph, every object carries a role waiting to be noticed."
        )
        return StoryResponse(
            title=f"A {payload.style.capitalize()} Moment in the Scene",
            style=payload.style,
            story=fallback_story,
            referenced_object_ids=[o.id for o in featured],
            mode="fallback",
            warning=warning,
        )
