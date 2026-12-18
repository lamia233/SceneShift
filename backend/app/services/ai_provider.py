import asyncio
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import logging
import os
import random
import time
from typing import Any, Optional

import httpx

from app.config.settings import Settings
from app.schemas.scene import GEMINI_SCENE_RESPONSE_SCHEMA, ChatMessage

logger = logging.getLogger("sceneshift.ai")

MAX_RETRY_ATTEMPTS = 3
RETRY_BACKOFF_SECONDS: tuple[float, ...] = (2.0, 4.0, 8.0)
RETRYABLE_STATUS_CODES: frozenset[int] = frozenset({429, 500, 502, 503, 504})


class AIProviderError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class AIProviderClient:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def _ensure_configured(self) -> None:
        if not self.settings.is_ai_configured:
            raise AIProviderError(
                "No AI API key is configured. Add AI_API_KEY in .env (project root or backend/.env) "
                "or in your deployment environment variables (e.g. Vercel) to enable live AI analysis.",
                status_code=503,
            )

    def build_timeout(self) -> httpx.Timeout:
        read_timeout = float(max(5, self.settings.ai_timeout_seconds))
        return httpx.Timeout(
            connect=min(15.0, read_timeout),
            read=read_timeout,
            write=min(30.0, read_timeout),
            pool=min(15.0, read_timeout),
        )

    async def complete_vision_json(
        self,
        system_prompt: str,
        user_prompt: str,
        image_base64: str,
        mime_type: str,
    ) -> str:
        self._ensure_configured()
        provider = self.settings.ai_provider
        if provider == "openai":
            return await self._openai_vision(system_prompt, user_prompt, image_base64, mime_type)
        if provider == "gemini":
            return await self._gemini_vision(system_prompt, user_prompt, image_base64, mime_type)
        if provider == "anthropic":
            return await self._anthropic_vision(system_prompt, user_prompt, image_base64, mime_type)
        raise AIProviderError(f"Unsupported AI provider: {provider}", status_code=400)

    async def complete_chat(
        self,
        system_prompt: str,
        history: list[ChatMessage],
        user_message: str,
        image_data_url: Optional[str] = None,
        expect_json: bool = False,
    ) -> str:
        self._ensure_configured()
        provider = self.settings.ai_provider
        if provider == "openai":
            return await self._openai_chat(system_prompt, history, user_message, image_data_url, expect_json)
        if provider == "gemini":
            return await self._gemini_chat(system_prompt, history, user_message, image_data_url, expect_json)
        if provider == "anthropic":
            return await self._anthropic_chat(system_prompt, history, user_message, image_data_url)
        raise AIProviderError(f"Unsupported AI provider: {provider}", status_code=400)

    @staticmethod
    def _extract_provider_error_info(resp: httpx.Response) -> tuple[str, str]:
        """Return (error_code_or_status, short_message) without exposing secrets."""
        try:
            body = resp.json()
            err = body.get("error") if isinstance(body, dict) else None
            if isinstance(err, dict):
                status = str(err.get("status") or err.get("type") or err.get("code") or "")
                message = str(err.get("message") or "")
                details = err.get("details")
                if isinstance(details, list):
                    for item in details:
                        if isinstance(item, dict) and item.get("reason"):
                            status = f"{status} {item['reason']}".strip()
                return status.strip(), message.strip()[:260]
        except ValueError:
            pass
        return "", resp.text.strip()[:260]

    @staticmethod
    def _parse_retry_after(resp: httpx.Response) -> Optional[float]:
        header = resp.headers.get("retry-after") or resp.headers.get("Retry-After")
        if not header:
            return None
        value = header.strip()
        try:
            seconds = float(value)
            if seconds > 0:
                return min(seconds, 60.0)
        except ValueError:
            pass
        try:
            dt = parsedate_to_datetime(value)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            delta = (dt - datetime.now(timezone.utc)).total_seconds()
            if delta > 0:
                return min(delta, 60.0)
        except (TypeError, ValueError):
            pass
        return None

    @classmethod
    def _compute_retry_delay(cls, retry_index: int, resp: httpx.Response) -> float:
        base_delay = RETRY_BACKOFF_SECONDS[min(retry_index, len(RETRY_BACKOFF_SECONDS) - 1)]
        retry_after = cls._parse_retry_after(resp)
        if retry_after is not None:
            jitter = random.uniform(0.0, 0.5)
            return retry_after + jitter
        jitter = random.uniform(0.0, base_delay * 0.25)
        return base_delay + jitter

    def _serverless_deadline(self) -> Optional[float]:
        """Cap total wall-clock time on Vercel serverless functions before the 60s platform kill."""
        if os.getenv("VERCEL"):
            budget = max(15.0, min(float(self.settings.ai_timeout_seconds), 52.0))
            return time.monotonic() + budget
        return None

    async def _post_json(
        self,
        url: str,
        headers: dict[str, str],
        payload: dict[str, Any],
        operation: str = "request",
        model_override: Optional[str] = None,
        max_attempts: int = MAX_RETRY_ATTEMPTS,
        deadline: Optional[float] = None,
    ) -> dict[str, Any]:
        provider = self.settings.ai_provider
        model = model_override or self.settings.resolved_model
        base_timeout = self.build_timeout()

        for attempt in range(1, max_attempts + 1):
            timeout = base_timeout
            if deadline is not None:
                remaining = deadline - time.monotonic()
                if remaining <= 2.0:
                    raise AIProviderError(
                        f"The {provider} service timed out before completing the request. Please retry.",
                        status_code=504,
                    )
                read_limit = min(float(base_timeout.read or self.settings.ai_timeout_seconds), remaining)
                timeout = httpx.Timeout(
                    connect=min(float(base_timeout.connect or 15.0), read_limit),
                    read=read_limit,
                    write=min(float(base_timeout.write or 30.0), read_limit),
                    pool=min(float(base_timeout.pool or 15.0), read_limit),
                )

            start = time.monotonic()
            logger.info(
                "AI %s attempt %d/%d started | provider=%s model=%s read_timeout=%.0fs connect_timeout=%.0fs",
                operation,
                attempt,
                max_attempts,
                provider,
                model,
                timeout.read or 0.0,
                timeout.connect or 0.0,
            )

            transport = httpx.AsyncHTTPTransport(retries=0)
            try:
                async with httpx.AsyncClient(timeout=timeout, transport=transport) as client:
                    resp = await client.post(url, headers=headers, json=payload)
            except httpx.TimeoutException as exc:
                elapsed = time.monotonic() - start
                phase = type(exc).__name__
                logger.error(
                    "AI %s attempt %d/%d timed out | provider=%s model=%s phase=%s elapsed=%.2fs configured_timeout=%.0fs",
                    operation,
                    attempt,
                    MAX_RETRY_ATTEMPTS,
                    provider,
                    model,
                    phase,
                    elapsed,
                    timeout.read or 0.0,
                )
                if isinstance(exc, httpx.ConnectTimeout):
                    msg = (
                        f"Timed out connecting to {provider} after {elapsed:.1f}s. "
                        "Check your network connection and retry."
                    )
                elif isinstance(exc, httpx.WriteTimeout):
                    msg = (
                        f"Timed out uploading the photograph to {provider} after {elapsed:.1f}s. "
                        "Try a smaller image or check your upload connection."
                    )
                else:
                    msg = (
                        f"The {provider} model ({model}) timed out after {elapsed:.1f}s "
                        f"(limit: {int(timeout.read or self.settings.ai_timeout_seconds)}s). "
                        "Verify your configured model name in .env or deployment environment variables, or retry."
                    )
                raise AIProviderError(msg, status_code=504) from exc
            except httpx.RequestError as exc:
                elapsed = time.monotonic() - start
                logger.error(
                    "AI %s attempt %d/%d network error | provider=%s model=%s error=%s elapsed=%.2fs",
                    operation,
                    attempt,
                    MAX_RETRY_ATTEMPTS,
                    provider,
                    model,
                    type(exc).__name__,
                    elapsed,
                )
                raise AIProviderError(
                    f"Could not reach the configured AI provider ({provider}). Check your internet connection and retry.",
                    status_code=502,
                ) from exc

            elapsed = time.monotonic() - start
            logger.info(
                "AI %s attempt %d/%d completed | provider=%s model=%s status=%d elapsed=%.2fs",
                operation,
                attempt,
                MAX_RETRY_ATTEMPTS,
                provider,
                model,
                resp.status_code,
                elapsed,
            )

            if resp.status_code < 400:
                try:
                    return resp.json()
                except ValueError as exc:
                    raise AIProviderError("AI provider returned non-JSON HTTP output.", status_code=502) from exc

            err_code, err_msg = self._extract_provider_error_info(resp)
            combined = f"{err_code} {err_msg}".lower()
            logger.warning(
                "AI %s attempt %d/%d provider error | provider=%s model=%s status=%d code=%s elapsed=%.2fs",
                operation,
                attempt,
                MAX_RETRY_ATTEMPTS,
                provider,
                model,
                resp.status_code,
                err_code or "unknown",
                elapsed,
            )

            # Never retry invalid API keys, unauthorized, forbidden, bad request, or invalid/missing model errors
            if (
                resp.status_code in (401, 403)
                or "api_key_invalid" in combined
                or "api key not valid" in combined
                or "invalid api key" in combined
                or "permission_denied" in combined
            ):
                raise AIProviderError(
                    f"Invalid or unauthorized API key for {provider}. Check AI_API_KEY in .env or deployment environment variables.",
                    status_code=401,
                )

            if resp.status_code == 404 or "not_found" in combined or "is not found" in combined:
                raise AIProviderError(
                    f"Configured {provider} model '{model}' was not found or is unsupported. "
                    "Check AI_MODEL in .env or deployment environment variables.",
                    status_code=404,
                )

            if resp.status_code == 400:
                detail = err_msg or "HTTP 400"
                raise AIProviderError(
                    f"AI provider ({provider}) rejected the request (400): {detail}",
                    status_code=502,
                )

            # Retry transient provider errors (HTTP 503, 429, and transient 5xx) up to max_attempts
            if resp.status_code in RETRYABLE_STATUS_CODES:
                if attempt < max_attempts:
                    delay = self._compute_retry_delay(attempt - 1, resp)
                    if deadline is not None and (deadline - time.monotonic()) <= delay + 8.0:
                        logger.warning(
                            "AI %s skipping retry sleep (%.2fs) to preserve serverless deadline | model=%s status=%d",
                            operation,
                            delay,
                            model,
                            resp.status_code,
                        )
                    else:
                        logger.warning(
                            "AI %s transient error | provider=%s model=%s status=%d attempt=%d/%d retrying_in=%.2fs",
                            operation,
                            provider,
                            model,
                            resp.status_code,
                            attempt,
                            max_attempts,
                            delay,
                        )
                        await asyncio.sleep(delay)
                        continue

                if resp.status_code == 429 or "resource_exhausted" in combined or "quota" in combined:
                    raise AIProviderError(
                        f"{provider} rate limit or quota exceeded after {max_attempts} attempts. "
                        "Please wait a moment and click Retry Analysis.",
                        status_code=429,
                    )
                if resp.status_code == 503:
                    raise AIProviderError(
                        f"{provider} service ({model}) is temporarily overloaded (503) after {max_attempts} attempts. "
                        "Your photograph is preserved—please click Retry Analysis.",
                        status_code=503,
                    )
                detail = err_msg or f"HTTP {resp.status_code}"
                raise AIProviderError(
                    f"AI provider ({provider}) returned a transient error ({resp.status_code}) after {max_attempts} attempts: {detail}",
                    status_code=502,
                )

            detail = err_msg or f"HTTP {resp.status_code}"
            raise AIProviderError(
                f"AI provider ({provider}) returned an error ({resp.status_code}): {detail}",
                status_code=502,
            )

        raise AIProviderError(f"AI provider ({provider}) failed after {MAX_RETRY_ATTEMPTS} attempts.", status_code=502)

    # ---------------- OpenAI (and OpenAI-compatible) ----------------

    def _openai_url(self) -> str:
        base = (self.settings.ai_base_url or "https://api.openai.com/v1").rstrip("/")
        return f"{base}/chat/completions"

    async def _openai_vision(
        self,
        system_prompt: str,
        user_prompt: str,
        image_base64: str,
        mime_type: str,
    ) -> str:
        data_url = f"data:{mime_type};base64,{image_base64}"
        payload = {
            "model": self.settings.resolved_model,
            "temperature": 0.2,
            "max_tokens": 2048,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": user_prompt},
                        {"type": "image_url", "image_url": {"url": data_url, "detail": "high"}},
                    ],
                },
            ],
        }
        data = await self._post_json(
            self._openai_url(),
            {
                "Authorization": f"Bearer {self.settings.ai_api_key.strip()}",
                "Content-Type": "application/json",
            },
            payload,
            operation="vision_analyze",
        )
        return self._extract_openai_text(data)

    async def _openai_chat(
        self,
        system_prompt: str,
        history: list[ChatMessage],
        user_message: str,
        image_data_url: Optional[str],
        expect_json: bool,
    ) -> str:
        messages: list[dict[str, Any]] = [{"role": "system", "content": system_prompt}]
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})

        if image_data_url and image_data_url.startswith("data:image/"):
            messages.append(
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": user_message},
                        {"type": "image_url", "image_url": {"url": image_data_url, "detail": "low"}},
                    ],
                }
            )
        else:
            messages.append({"role": "user", "content": user_message})

        payload: dict[str, Any] = {
            "model": self.settings.resolved_model,
            "temperature": 0.7 if not expect_json else 0.6,
            "max_tokens": 1536 if expect_json else 1024,
            "messages": messages,
        }
        if expect_json:
            payload["response_format"] = {"type": "json_object"}

        data = await self._post_json(
            self._openai_url(),
            {
                "Authorization": f"Bearer {self.settings.ai_api_key.strip()}",
                "Content-Type": "application/json",
            },
            payload,
            operation="chat_json" if expect_json else "chat",
        )
        return self._extract_openai_text(data)

    @staticmethod
    def _extract_openai_text(data: dict[str, Any]) -> str:
        try:
            content = data["choices"][0]["message"]["content"]
            if isinstance(content, str) and content.strip():
                return content
        except (KeyError, IndexError, TypeError):
            pass
        raise AIProviderError("AI provider returned an unexpected response shape.", status_code=502)

    # ---------------- Google Gemini ----------------

    def _gemini_url(self, model: Optional[str] = None) -> str:
        target = model or self.settings.resolved_model
        return f"https://generativelanguage.googleapis.com/v1beta/models/{target}:generateContent"

    def _gemini_headers(self) -> dict[str, str]:
        # Pass the API key via header (not URL query string) so it can never leak into URLs or logs.
        return {
            "Content-Type": "application/json",
            "x-goog-api-key": self.settings.ai_api_key.strip(),
        }

    @staticmethod
    def _supports_thinking_budget(model: str) -> bool:
        """Non-lite Gemini 2.5+/3.x models default to dynamic thinking; disable it for low-latency JSON."""
        m = model.lower()
        if "lite" in m:
            return False
        return any(tag in m for tag in ("gemini-2.5", "gemini-3"))

    def _build_gemini_vision_payload(
        self,
        model: str,
        system_prompt: str,
        user_prompt: str,
        image_base64: str,
        mime_type: str,
    ) -> dict[str, Any]:
        gen_cfg: dict[str, Any] = {
            "temperature": 0.2,
            "maxOutputTokens": 4096,
            "responseMimeType": "application/json",
            "responseSchema": GEMINI_SCENE_RESPONSE_SCHEMA,
        }
        if self._supports_thinking_budget(model):
            gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}

        return {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {"text": user_prompt},
                        {"inlineData": {"mimeType": mime_type, "data": image_base64}},
                    ],
                }
            ],
            "generationConfig": gen_cfg,
        }

    async def _gemini_vision(
        self,
        system_prompt: str,
        user_prompt: str,
        image_base64: str,
        mime_type: str,
    ) -> str:
        primary = self.settings.resolved_model
        deadline = self._serverless_deadline()
        payload = self._build_gemini_vision_payload(primary, system_prompt, user_prompt, image_base64, mime_type)
        try:
            data = await self._post_json(
                self._gemini_url(primary),
                self._gemini_headers(),
                payload,
                operation="vision_analyze",
                model_override=primary,
                deadline=deadline,
            )
            return self._extract_gemini_text(data)
        except AIProviderError as exc:
            fallbacks = self.settings.fallback_models
            if exc.status_code not in (503, 504) or not fallbacks:
                raise
            last_exc: AIProviderError = exc
            for fallback in fallbacks:
                if deadline is not None and (deadline - time.monotonic()) <= 6.0:
                    break
                logger.warning(
                    "AI vision_analyze primary model=%s unavailable (%d); attempting fallback model=%s",
                    primary,
                    last_exc.status_code,
                    fallback,
                )
                fb_payload = self._build_gemini_vision_payload(
                    fallback, system_prompt, user_prompt, image_base64, mime_type
                )
                try:
                    data = await self._post_json(
                        self._gemini_url(fallback),
                        self._gemini_headers(),
                        fb_payload,
                        operation="vision_analyze_fallback",
                        model_override=fallback,
                        max_attempts=1,
                        deadline=deadline,
                    )
                    return self._extract_gemini_text(data)
                except AIProviderError as fb_exc:
                    last_exc = fb_exc
                    if fb_exc.status_code not in (503, 504):
                        raise
            raise last_exc

    def _build_gemini_chat_payload(
        self,
        model: str,
        system_prompt: str,
        contents: list[dict[str, Any]],
        expect_json: bool,
    ) -> dict[str, Any]:
        gen_cfg: dict[str, Any] = {
            "temperature": 0.7 if not expect_json else 0.6,
            "maxOutputTokens": 2048 if expect_json else 1024,
        }
        if expect_json:
            gen_cfg["responseMimeType"] = "application/json"
        if self._supports_thinking_budget(model):
            gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}
        return {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": contents,
            "generationConfig": gen_cfg,
        }

    async def _gemini_chat(
        self,
        system_prompt: str,
        history: list[ChatMessage],
        user_message: str,
        image_data_url: Optional[str],
        expect_json: bool,
    ) -> str:
        contents: list[dict[str, Any]] = []
        for msg in history:
            role = "model" if msg.role == "assistant" else "user"
            contents.append({"role": role, "parts": [{"text": msg.content}]})

        user_parts: list[dict[str, Any]] = [{"text": user_message}]
        if image_data_url and image_data_url.startswith("data:image/") and ";base64," in image_data_url:
            header, b64 = image_data_url.split(";base64,", 1)
            mime = header.replace("data:", "")
            user_parts.append({"inlineData": {"mimeType": mime, "data": b64}})

        contents.append({"role": "user", "parts": user_parts})

        primary = self.settings.resolved_model
        deadline = self._serverless_deadline()
        operation = "chat_json" if expect_json else "chat"
        payload = self._build_gemini_chat_payload(primary, system_prompt, contents, expect_json)
        try:
            data = await self._post_json(
                self._gemini_url(primary),
                self._gemini_headers(),
                payload,
                operation=operation,
                model_override=primary,
                deadline=deadline,
            )
            return self._extract_gemini_text(data)
        except AIProviderError as exc:
            fallbacks = self.settings.fallback_models
            if exc.status_code not in (503, 504) or not fallbacks:
                raise
            last_exc: AIProviderError = exc
            for fallback in fallbacks:
                if deadline is not None and (deadline - time.monotonic()) <= 6.0:
                    break
                logger.warning(
                    "AI %s primary model=%s unavailable (%d); attempting fallback model=%s",
                    operation,
                    primary,
                    last_exc.status_code,
                    fallback,
                )
                fb_payload = self._build_gemini_chat_payload(fallback, system_prompt, contents, expect_json)
                try:
                    data = await self._post_json(
                        self._gemini_url(fallback),
                        self._gemini_headers(),
                        fb_payload,
                        operation=f"{operation}_fallback",
                        model_override=fallback,
                        max_attempts=1,
                        deadline=deadline,
                    )
                    return self._extract_gemini_text(data)
                except AIProviderError as fb_exc:
                    last_exc = fb_exc
                    if fb_exc.status_code not in (503, 504):
                        raise
            raise last_exc

    @staticmethod
    def _extract_gemini_text(data: dict[str, Any]) -> str:
        candidates = data.get("candidates") if isinstance(data, dict) else None
        if not isinstance(candidates, list) or not candidates:
            raise AIProviderError("Gemini returned an empty response with no candidates.", status_code=502)

        candidate = candidates[0] if isinstance(candidates[0], dict) else {}
        finish_reason = str(candidate.get("finishReason") or "UNKNOWN")
        usage = data.get("usageMetadata") if isinstance(data.get("usageMetadata"), dict) else {}
        logger.info(
            "Gemini candidate metadata | finishReason=%s promptTokens=%s candidatesTokens=%s thoughtsTokens=%s",
            finish_reason,
            usage.get("promptTokenCount"),
            usage.get("candidatesTokenCount"),
            usage.get("thoughtsTokenCount"),
        )

        content = candidate.get("content") if isinstance(candidate.get("content"), dict) else {}
        parts = content.get("parts")
        if not isinstance(parts, list) or not parts:
            raise AIProviderError("Gemini returned an empty response.", status_code=502)

        # Exclude internal reasoning/thought parts (e.g. Gemini 2.5/3.x thought=True) so JSON is never corrupted.
        output_chunks = [
            p.get("text", "")
            for p in parts
            if isinstance(p, dict) and not p.get("thought") and isinstance(p.get("text"), str)
        ]
        text = "".join(output_chunks).strip()

        if finish_reason == "MAX_TOKENS":
            raise AIProviderError(
                "Gemini response was truncated before completing the scene JSON (MAX_TOKENS). Please retry analysis.",
                status_code=502,
            )

        if not text:
            raise AIProviderError("Gemini returned an empty text response.", status_code=502)

        return text

    # ---------------- Anthropic Claude ----------------

    async def _anthropic_vision(
        self,
        system_prompt: str,
        user_prompt: str,
        image_base64: str,
        mime_type: str,
    ) -> str:
        payload = {
            "model": self.settings.resolved_model,
            "max_tokens": 2048,
            "temperature": 0.2,
            "system": system_prompt,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "source": {"type": "base64", "media_type": mime_type, "data": image_base64},
                        },
                        {"type": "text", "text": user_prompt},
                    ],
                }
            ],
        }
        data = await self._post_json(
            "https://api.anthropic.com/v1/messages",
            {
                "x-api-key": self.settings.ai_api_key.strip(),
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            payload,
            operation="vision_analyze",
        )
        return self._extract_anthropic_text(data)

    async def _anthropic_chat(
        self,
        system_prompt: str,
        history: list[ChatMessage],
        user_message: str,
        image_data_url: Optional[str],
    ) -> str:
        messages: list[dict[str, Any]] = []
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})

        if image_data_url and image_data_url.startswith("data:image/") and ";base64," in image_data_url:
            header, b64 = image_data_url.split(";base64,", 1)
            mime = header.replace("data:", "")
            messages.append(
                {
                    "role": "user",
                    "content": [
                        {"type": "image", "source": {"type": "base64", "media_type": mime, "data": b64}},
                        {"type": "text", "text": user_message},
                    ],
                }
            )
        else:
            messages.append({"role": "user", "content": user_message})

        payload = {
            "model": self.settings.resolved_model,
            "max_tokens": 1024,
            "temperature": 0.7,
            "system": system_prompt,
            "messages": messages,
        }
        data = await self._post_json(
            "https://api.anthropic.com/v1/messages",
            {
                "x-api-key": self.settings.ai_api_key.strip(),
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            payload,
            operation="chat",
        )
        return self._extract_anthropic_text(data)

    @staticmethod
    def _extract_anthropic_text(data: dict[str, Any]) -> str:
        try:
            blocks = data["content"]
            text = "".join(b.get("text", "") for b in blocks if isinstance(b, dict) and b.get("type") == "text")
            if text.strip():
                return text
        except (KeyError, IndexError, TypeError):
            pass
        raise AIProviderError("Anthropic returned an unexpected response shape.", status_code=502)
