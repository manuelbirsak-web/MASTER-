from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path


@dataclass(frozen=True)
class RuntimeConfig:
    mode: str = "paper"
    state_db: Path = Path("data/crypto_trader.sqlite")
    log_level: str = "INFO"

    def __post_init__(self) -> None:
        if self.mode != "paper":
            raise ValueError("live runtime is not available in the current release")
        if not str(self.state_db).strip():
            raise ValueError("state_db is required")
        if not self.log_level.strip():
            raise ValueError("log_level is required")


@dataclass(frozen=True)
class Health:
    timestamp: str
    mode: str
    state_path: str
    status: str


def health(config: RuntimeConfig) -> Health:
    return Health(
        timestamp=datetime.now(timezone.utc).isoformat(),
        mode=config.mode,
        state_path=str(config.state_db),
        status="PASS",
    )
