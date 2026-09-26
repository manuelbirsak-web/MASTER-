"""MASTER executable core."""
from .host_adapter import HostInvocation, MasterHostAdapter
from .vnext_runtime import (
    PIPELINE, CriticRecord, ExecutionState, GuardianRecord, MasterBlocked,
    MasterOrchestrator, Route, Status, Task, ValidationRecord,
)
__version__ = "0.3.0"
__all__ = [
    "PIPELINE", "CriticRecord", "ExecutionState", "GuardianRecord",
    "MasterBlocked", "MasterOrchestrator", "Route", "Status", "Task",
    "ValidationRecord", "HostInvocation", "MasterHostAdapter",
]
