import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_master_configuration_is_valid():
    result = subprocess.run(
        [sys.executable, "-m", "master_core.validate_config"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )

    assert result.returncode == 0, (
        "MASTER configuration validation failed:\n"
        f"stdout:\n{result.stdout}\n"
        f"stderr:\n{result.stderr}"
    )

    assert "MASTER CONFIGURATION: PASS" in result.stdout
