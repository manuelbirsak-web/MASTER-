import base64
import hashlib
import hmac
from urllib.parse import urlencode

import pytest

from crypto_trader.kraken import KrakenSpotClient


def test_sign_matches_protocol():
    secret = base64.b64encode(b"test-secret").decode()
    client = KrakenSpotClient("public", secret)
    data = {"nonce": 12345}
    path = "/0/private/GetApiKeyInfo"
    encoded = urlencode(data).encode()
    expected = base64.b64encode(
        hmac.new(
            base64.b64decode(secret),
            path.encode() + hashlib.sha256(encoded).digest(),
            hashlib.sha512,
        ).digest()
    ).decode()

    assert client._sign(path, data) == expected


def test_env_client_cannot_arm_live(monkeypatch):
    monkeypatch.setenv("KRAKEN_API_KEY", "public")
    monkeypatch.setenv("KRAKEN_API_SECRET", "secret")
    monkeypatch.setenv("KRAKEN_LIVE_ENABLED", "true")
    monkeypatch.setenv("MASTER_LIVE_RELEASED", "true")

    client = KrakenSpotClient.from_env()

    assert client.live_enabled is False
    with pytest.raises(RuntimeError, match="LIVE_TRADING_BLOCKED"):
        client.place_order(type="sell", pair="BTC/EUR", volume="0.01")
