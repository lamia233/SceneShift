import base64
import io
import os
import tempfile
from dataclasses import dataclass

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

FORMAT_TO_MIME = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
}


@dataclass
class PreparedImage:
    width: int
    height: int
    mime_type: str
    base64_data: str


async def validate_and_prepare_image(
    upload: UploadFile,
    max_size_bytes: int,
    max_vision_dimension: int = 1024,
) -> PreparedImage:
    filename = (upload.filename or "").lower()
    ext = os.path.splitext(filename)[1]
    content_type = (upload.content_type or "").lower()

    if ext and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP photograph.",
        )

    if content_type and content_type not in ALLOWED_MIME_TYPES and content_type != "application/octet-stream":
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP photograph.",
        )

    raw_bytes = await upload.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    if len(raw_bytes) > max_size_bytes:
        max_mb = max_size_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds the {max_mb} MB size limit. Please choose a smaller photograph.",
        )

    tmp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext or ".img") as tmp:
            tmp.write(raw_bytes)
            tmp_path = tmp.name

        try:
            with Image.open(tmp_path) as img:
                img.verify()
        except (UnidentifiedImageError, OSError):
            raise HTTPException(
                status_code=400,
                detail="This file is not a valid image. Please upload a JPG, JPEG, PNG, or WEBP photograph.",
            )

        with Image.open(tmp_path) as img:
            fmt = (img.format or "").upper()
            if fmt not in FORMAT_TO_MIME:
                raise HTTPException(
                    status_code=400,
                    detail="Unsupported image encoding. Only JPG, JPEG, PNG, and WEBP are accepted.",
                )

            oriented = ImageOps.exif_transpose(img)
            orig_width, orig_height = oriented.size

            # Resize a copy for vision inference while preserving exact aspect ratio
            vision_img = oriented.copy()
            if max(orig_width, orig_height) > max_vision_dimension:
                vision_img.thumbnail((max_vision_dimension, max_vision_dimension), Image.Resampling.LANCZOS)

            if vision_img.mode != "RGB":
                vision_img = vision_img.convert("RGB")

            buf = io.BytesIO()
            vision_img.save(buf, format="JPEG", quality=82, optimize=True)
            b64 = base64.b64encode(buf.getvalue()).decode("ascii")

            return PreparedImage(
                width=orig_width,
                height=orig_height,
                mime_type="image/jpeg",
                base64_data=b64,
            )
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass
