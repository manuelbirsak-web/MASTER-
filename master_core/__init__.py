"""MASTER executable core."""
from .host_adapter import HostInvocation, MasterHostAdapter
from .agent_registry import AgentDescriptor, AgentRegistry, AgentRegistryBlocked
from .skill_registry import SkillDescriptor, SkillRegistry, SkillRegistryBlocked
from .tool_registry import ToolDescriptor, ToolRegistry, ToolRegistryBlocked
from .critic_contract import CriticContractBlocked, IndependentCriticContract, validate_critic_independence
from .guardian_contract import GuardianContractBlocked, GuardianReleaseContract
from .observability import ObservabilityContract, ObservabilityContractBlocked, validate_observability
from .controlled_learning import ControlledLearningBlocked, ControlledLearningContract, LearningProposal, validate_learning_proposal
from .runtime_registry import RuntimeDescriptor, RuntimeRegistry, RuntimeRegistryBlocked
from .runtime_adapter import CanonicalRuntimeAdapter, RuntimeAdapterBlocked, RuntimeAdapterContract
from .vnext_runtime import (
    PIPELINE, CriticRecord, EvidenceRecord, ExecutionState, GuardianRecord, MasterBlocked,
    MasterOrchestrator, Route, Specification, Status, Task, ValidationRecord,
)
__version__ = "1.3.0"
__all__ = [
    "PIPELINE", "CriticRecord", "EvidenceRecord", "ExecutionState", "GuardianRecord",
    "MasterBlocked", "MasterOrchestrator", "Route", "Specification", "Status", "Task",
    "ValidationRecord", "HostInvocation", "MasterHostAdapter", "AgentDescriptor", "AgentRegistry", "AgentRegistryBlocked", "SkillDescriptor", "SkillRegistry", "SkillRegistryBlocked", "ToolDescriptor", "ToolRegistry", "ToolRegistryBlocked", "CriticContractBlocked", "IndependentCriticContract", "validate_critic_independence", "GuardianContractBlocked", "GuardianReleaseContract", "ObservabilityContract", "ObservabilityContractBlocked", "validate_observability", "ControlledLearningBlocked", "ControlledLearningContract", "LearningProposal", "validate_learning_proposal", "RuntimeDescriptor", "RuntimeRegistry", "RuntimeRegistryBlocked", "CanonicalRuntimeAdapter", "RuntimeAdapterBlocked", "RuntimeAdapterContract",
]
