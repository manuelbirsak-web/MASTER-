"""Governed, portable MASTER Skill Registry."""
from __future__ import annotations
from dataclasses import dataclass
from typing import Iterable, Mapping

class SkillRegistryBlocked(RuntimeError):
    pass

@dataclass(frozen=True)
class SkillDescriptor:
    skill_id: str
    version: str
    status: str
    entrypoint: str
    evidence_required: bool = True
    validation_required: bool = True
    critic_required: bool = True
    guardian_required: bool = True

class SkillRegistry:
    def __init__(self, skills: Iterable[SkillDescriptor] = ()) -> None:
        self._skills: dict[str, SkillDescriptor] = {}
        for skill in skills:
            self.register(skill)

    def register(self, skill: SkillDescriptor) -> None:
        if not skill.skill_id.strip() or not skill.version.strip() or not skill.entrypoint.strip():
            raise SkillRegistryBlocked("Skill identity, version and entrypoint are mandatory.")
        if skill.skill_id in self._skills:
            raise SkillRegistryBlocked(f"Duplicate skill_id: {skill.skill_id}")
        if skill.status != "RELEASED":
            raise SkillRegistryBlocked(f"Only RELEASED skills may enter the executable registry: {skill.skill_id}")
        self._skills[skill.skill_id] = skill

    def resolve(self, skill_ids: Iterable[str]) -> tuple[SkillDescriptor, ...]:
        requested = tuple(skill_ids)
        if not requested:
            raise SkillRegistryBlocked("At least one released Skill must be selected.")
        missing = tuple(x for x in requested if x not in self._skills)
        if missing:
            raise SkillRegistryBlocked(f"Requested skills are unavailable: {missing}")
        return tuple(self._skills[x] for x in requested)

    def snapshot(self) -> Mapping[str, SkillDescriptor]:
        return dict(self._skills)
