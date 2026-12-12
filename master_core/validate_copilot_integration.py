"""Deterministic validation of the repository's GitHub Copilot integration."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = (
    ROOT / ".github/copilot-instructions.md",
    ROOT / ".github/agents/master.agent.md",
    ROOT / ".github/skills/master-governance/SKILL.md",
    ROOT / ".github/skills/master-validation/SKILL.md",
    ROOT / ".github/hooks/master-governance.json",
    ROOT / "master_core/copilot_adapter.py",
)

def main() -> int:
    missing = [str(p.relative_to(ROOT)) for p in REQUIRED if not p.is_file()]
    if missing:
        print("MASTER_COPILOT_BLOCKED: missing integration files:")
        for item in missing:
            print(f" - {item}")
        return 1
    for path in (ROOT / ".github/copilot-instructions.md", ROOT / ".github/agents/master.agent.md"):
        text = path.read_text()
        for token in ("VALIDATION", "CRITIC", "GUARDIAN", "RELEASE", "fail-closed", "cross-runtime", "MASTER-HOST-ADAPTER-vNext"):
            if token not in text:
                print(f"MASTER_COPILOT_BLOCKED: {path.relative_to(ROOT)} missing {token}")
                return 1
    print("MASTER Copilot integration validation: PASS")
    return 0

if __name__ == "__main__":
    sys.exit(main())