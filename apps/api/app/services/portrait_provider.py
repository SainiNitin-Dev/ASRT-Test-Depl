"""
Modular AI Driver Portrait Provider Abstraction.

CRITICAL DESIGN RULES:
1. Original uploaded face photographs are ALWAYS preserved untouched.
2. No paid AI image API is ever activated silently.
3. No generated portrait is ever published without explicit driver approval.
4. Face-preservation quality must never be overstated without real testing.
"""

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class PortraitGenerationRequest:
    driver_id: str
    original_media_path: str
    suit_design_key: str


@dataclass(frozen=True)
class PortraitGenerationResult:
    success: bool
    provider_name: str
    generated_media_path: str | None = None
    message: str = ""


class PortraitGenerationProvider(Protocol):
    name: str

    async def generate(self, req: PortraitGenerationRequest) -> PortraitGenerationResult: ...


class DisabledPortraitProvider:
    name = "disabled"

    async def generate(self, req: PortraitGenerationRequest) -> PortraitGenerationResult:
        return PortraitGenerationResult(
            success=False,
            provider_name=self.name,
            generated_media_path=None,
            message=(
                "AI Driver Portrait generation provider is not yet connected. "
                "Your original photo has been preserved safely. Connect an approved open-source "
                "or external image provider in environment settings to enable portrait generation."
            ),
        )


def get_portrait_provider(provider_name: str) -> PortraitGenerationProvider:
    # Future providers (e.g., local ComfyUI/IP-Adapter worker or approved external API)
    # plug in here without changing API routes or database models.
    return DisabledPortraitProvider()
