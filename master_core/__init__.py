"""MASTER executable core."""
from .host_adapter import HostInvocation, MasterHostAdapter
from .skill_registry import SkillDescriptor, SkillRegistry, SkillRegistryBlocked
from .vnext_runtime import (
    PIPELINE, CriticRecord, EvidenceRecord, ExecutionState, GuardianRecord, MasterBlocked,
    MasterOrchestrator, Route, Specification, Status, Task, ValidationRecord,
)
__version__ = "0.3.0"
__all__ = [
    "PIPELINE", "CriticRecord", "EvidenceRecord", "ExecutionState", "GuardianRecord",
    "MasterBlocked", "MasterOrchestrator", "Route", "Specification", "Status", "Task",
    "ValidationRecord", "HostInvocation", "MasterHostAdapter", "SkillDescriptor", "SkillRegistry", "SkillRegistryBlocked",
]
