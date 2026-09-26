import pytest

from master_core.critic_contract import (
    CriticContractBlocked, IndependentCriticContract, validate_critic_independence,
)
from master_core.vnext_runtime import CriticRecord, Route


def _route(agents=("MASTER-SPECIALIST-GENERAL",)):
    return Route("T", "review", (), (), (), ("SKILL",), agents, ("TOOL",), (), ())


def test_independent_critic_passes_for_distinct_reviewer():
    record = CriticRecord("PASS", reviewer="MASTER.CRITIC", independence_basis="separate-role")
    IndependentCriticContract().validate(record, _route())


def test_independent_critic_blocks_reviewer_overlap():
    record = CriticRecord("PASS", reviewer="MASTER-SPECIALIST-GENERAL", independence_basis="separate-role")
    with pytest.raises(CriticContractBlocked):
        IndependentCriticContract().validate(record, _route())


def test_independent_critic_blocks_missing_basis():
    record = CriticRecord("PASS", reviewer="MASTER.CRITIC", independence_basis="")
    with pytest.raises(CriticContractBlocked):
        IndependentCriticContract().validate(record, _route())


def test_independent_critic_status_must_pass():
    record = CriticRecord("FAIL", reviewer="MASTER.CRITIC", independence_basis="separate-role")
    with pytest.raises(CriticContractBlocked):
        validate_critic_independence(record, ("MASTER-SPECIALIST-GENERAL",))
