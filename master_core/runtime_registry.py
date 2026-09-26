"""Governed provider/runtime registry for MASTER vNext."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Mapping


class RuntimeRegistryBlocked(RuntimeError):
    """Raised when a runtime cannot participate in MASTER safely."""


@dataclass(frozen=True)
class RuntimeDescriptor:
    runtime_id: str
    version: str
    status: str
    provider_id: str
    adapter_contract: str = "MASTER-HOST-ADAPTER-vNext"
    capabilities: tuple[str, ...] = ()
    governance_override_allowed: bool = False


class RuntimeRegistry:
    """Registry for portable host adapters; runtimes have no governance authority."""

    def __init__(self, runtimes: Iterable[RuntimeDescriptor] = ()) -> None:
        self._runtimes: dict[str, RuntimeDescriptor] = {}
        for runtime in runtimes:
            self.register(runtime)

    def register(self, runtime: RuntimeDescriptor) -> None:
        if not runtime.runtime_id.strip() or not runtime.version.strip():
            raise RuntimeRegistryBlocked("Runtime identity and version are mandatory.")
        if not runtime.provider_id.strip():
            raise RuntimeRegistryBlocked("Runtime provider identity is mandatory.")
        if runtime.runtime_id in self._runtimes:
            raise RuntimeRegistryBlocked(f"Duplicate runtime_id: {runtime.runtime_id}")
        if runtime.status != "RELEASED":
            raise RuntimeRegistryBlocked(
                f"Only RELEASED runtimes may enter the registry: {runtime.runtime_id}"
            )
        if runtime.adapter_contract != "MASTER-HOST-ADAPTER-vNext":
            raise RuntimeRegistryBlocked(
                f"Unsupported host contract: {runtime.adapter_contract}"
            )
        if runtime.governance_override_allowed:
            raise RuntimeRegistryBlocked(
                f"Runtime governance override is prohibited: {runtime.runtime_id}"
            )
        self._runtimes[runtime.runtime_id] = runtime

    def resolve(self, runtime_id: str) -> RuntimeDescriptor:
        if not runtime_id.strip():
            raise RuntimeRegistryBlocked("Runtime identity is required.")
        try:
            return self._runtimes[runtime_id]
        except KeyError as exc:
            raise RuntimeRegistryBlocked(
                f"Requested runtime is unavailable: {runtime_id}"
            ) from exc

    def snapshot(self) -> Mapping[str, RuntimeDescriptor]:
        return dict(self._runtimes)
