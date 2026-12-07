from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import threading
import time
from typing import Any
from urllib.parse import urlencode
from urllib.request import Request, urlopen


class KrakenAPIError(RuntimeError):
    pass


class KrakenSpotClient:
    """
    Read-only Kraken Spot REST client.

    Live order placement is intentionally not implemented in this adapter.
    A future live adapter must be a separately released MASTER component.
    No withdrawal/funding endpoints are implemented.
    """

    BASE_URL = "https://api.kraken.com/0"

    def __init__(
        self,
        api_key: str,
        api_secret: str,
        *,
        timeout_seconds: float = 10.0,
    ) -> None:
        if not api_key or not api_secret:
            raise ValueError("KRAKEN_API_KEY and KRAKEN_API_SECRET are required")
        self.api_key = api_key
        self.api_secret = api_secret
        self.timeout_seconds = timeout_seconds
        self._lock = threading.Lock()
        self._last_nonce = 0

    @classmethod
    def from_env(cls) -> "KrakenSpotClient":
        return cls(
            os.environ.get("KRAKEN_API_KEY", ""),
            os.environ.get("KRAKEN_API_SECRET", ""),
        )

    def _nonce(self) -> int:
        with self._lock:
            candidate = time.time_ns() // 1_000_000
            self._last_nonce = max(candidate, self._last_nonce + 1)
            return self._last_nonce

    def _sign(self, path: str, data: dict[str, Any]) -> str:
        encoded = urlencode(data).encode()
        message = path.encode() + hashlib.sha256(encoded).digest()
        secret = base64.b64decode(self.api_secret)
        return base64.b64encode(
            hmac.new(secret, message, hashlib.sha512).digest()
        ).decode()

    def private_post(
        self,
        endpoint: str,
        data: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        path = f"/0/private/{endpoint}"
        payload = dict(data or {})
        payload["nonce"] = self._nonce()
        body = urlencode(payload).encode()

        request = Request(
            self.BASE_URL + f"/private/{endpoint}",
            data=body,
            headers={
                "API-Key": self.api_key,
                "API-Sign": self._sign(path, payload),
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": "MASTER-crypto-trader/1.0",
            },
            method="POST",
        )
        with urlopen(request, timeout=self.timeout_seconds) as response:
            raw = response.read().decode("utf-8")

        parsed = json.loads(raw)
        errors = parsed.get("error") or []
        if errors:
            raise KrakenAPIError("; ".join(str(item) for item in errors))
        return parsed.get("result") or {}

    def get_api_key_info(self) -> dict[str, Any]:
        return self.private_post("GetApiKeyInfo")

    def get_balance(self) -> dict[str, Any]:
        return self.private_post("Balance")

    def place_order(self, **order: Any) -> dict[str, Any]:
        raise RuntimeError("LIVE_TRADING_BLOCKED")
