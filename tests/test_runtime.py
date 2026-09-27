from pathlib import Path

import pytest

from crypto_trader.runtime import RuntimeConfig, health


def test_runtime_is_paper_only():
    config = RuntimeConfig()
    result = health(config)
    assert result.mode == "paper"
    assert result.status == "PASS"


def test_runtime_rejects_live_mode():
    with pytest.raises(ValueError, match="live runtime is not available"):
        RuntimeConfig(mode="live")


def test_runtime_accepts_persistent_state_path():
    path = Path("data/crypto_trader.sqlite")
    config = RuntimeConfig(state_db=path)
    assert config.state_db == path
