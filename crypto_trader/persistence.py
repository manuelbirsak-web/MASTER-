from __future__ import annotations

import sqlite3
from pathlib import Path


class StateStore:
    def mark_once(self, key: str) -> bool:
        raise NotImplementedError

    def is_marked(self, key: str) -> bool:
        raise NotImplementedError


class InMemoryStateStore(StateStore):
    def __init__(self) -> None:
        self._keys: set[str] = set()

    def mark_once(self, key: str) -> bool:
        if key in self._keys:
            return False
        self._keys.add(key)
        return True

    def is_marked(self, key: str) -> bool:
        return key in self._keys


class SQLiteStateStore(StateStore):
    def __init__(self, path: str | Path) -> None:
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS once_keys "
                "(key TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
            )

    def _connect(self) -> sqlite3.Connection:
        con = sqlite3.connect(self.path, timeout=10, isolation_level="IMMEDIATE")
        con.execute("PRAGMA journal_mode=WAL")
        return con

    def mark_once(self, key: str) -> bool:
        with self._connect() as con:
            cur = con.execute("INSERT OR IGNORE INTO once_keys(key) VALUES (?)", (key,))
            return cur.rowcount == 1

    def is_marked(self, key: str) -> bool:
        with self._connect() as con:
            row = con.execute("SELECT 1 FROM once_keys WHERE key=?", (key,)).fetchone()
            return row is not None
