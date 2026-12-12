import copy

import yaml

import master_core.validate_config as validator


def test_invalid_configuration_is_rejected(tmp_path, monkeypatch):
    with validator.CONFIG_PATH.open("r", encoding="utf-8") as file:
        config = yaml.safe_load(file)

    invalid_config = copy.deepcopy(config)
    invalid_config["system"]["version"] = "0.1"

    invalid_config_path = tmp_path / "master.yaml"

    with invalid_config_path.open("w", encoding="utf-8") as file:
        yaml.safe_dump(invalid_config, file, sort_keys=False)

    monkeypatch.setattr(validator, "CONFIG_PATH", invalid_config_path)

    result = validator.validate_configuration()

    assert result == 1
