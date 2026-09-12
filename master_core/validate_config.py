from pathlib import Path
import json
import sys

import yaml
from jsonschema import Draft202012Validator


ROOT = Path(__file__).resolve().parents[1]

CONFIG_PATH = ROOT / "00_CORE" / "master.yaml"
SCHEMA_PATH = ROOT / "00_CORE" / "schemas" / "master.schema.json"


def load_yaml(path: Path):
    with path.open("r", encoding="utf-8") as file:
        return yaml.safe_load(file)


def load_json(path: Path):
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def validate_configuration() -> int:
    try:
        config = load_yaml(CONFIG_PATH)
        schema = load_json(SCHEMA_PATH)

        Draft202012Validator.check_schema(schema)

        validator = Draft202012Validator(schema)
        errors = sorted(
            validator.iter_errors(config),
            key=lambda error: list(error.path),
        )

        if errors:
            print("MASTER CONFIGURATION: FAIL")

            for error in errors:
                location = ".".join(str(part) for part in error.path)
                if not location:
                    location = "<root>"

                print(f"- {location}: {error.message}")

            return 1

        print("MASTER CONFIGURATION: PASS")
        return 0

    except FileNotFoundError as error:
        print("MASTER CONFIGURATION: BLOCKED")
        print(f"- Missing file: {error.filename}")
        return 2

    except (yaml.YAMLError, json.JSONDecodeError) as error:
        print("MASTER CONFIGURATION: BLOCKED")
        print(f"- Invalid configuration or schema syntax: {error}")
        return 2

    except Exception as error:
        print("MASTER CONFIGURATION: BLOCKED")
        print(f"- Unexpected validation error: {error}")
        return 2


if __name__ == "__main__":
    sys.exit(validate_configuration())
