import pytest
from master_core.skill_registry import SkillDescriptor, SkillRegistry, SkillRegistryBlocked

def _skill(skill_id="MASTER-CORE-EXECUTION"):
    return SkillDescriptor(skill_id, "1.0.0", "RELEASED", "master_core.executor")

def test_registry_resolves_released_skill():
    registry = SkillRegistry([_skill()])
    assert registry.resolve(("MASTER-CORE-EXECUTION",))[0].skill_id == "MASTER-CORE-EXECUTION"

def test_registry_blocks_missing_skill():
    with pytest.raises(SkillRegistryBlocked):
        SkillRegistry([_skill()]).resolve(("UNKNOWN",))

def test_registry_blocks_unreleased_skill():
    with pytest.raises(SkillRegistryBlocked):
        SkillRegistry([SkillDescriptor("X", "1.0.0", "DRAFT", "x")])

def test_registry_blocks_empty_selection():
    with pytest.raises(SkillRegistryBlocked):
        SkillRegistry([_skill()]).resolve(())
