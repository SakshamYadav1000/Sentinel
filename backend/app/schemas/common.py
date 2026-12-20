from typing import Any

from pydantic import BaseModel


class APIResponse(BaseModel):
    success: bool
    data: Any = None
    error: dict[str, Any] | None = None
