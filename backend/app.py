"""Einer fehlt — Backend-API für die globale Bestenliste.

Endpoints:
  GET  /api/leaderboard/{anordnung}   → {entries: [{name, suchzeit_ms}, ...]} Top-10
  POST /api/scores                    → {ok, id, rang, ist_in_top_10} | 422 | 503

Schema: siehe docstring bei _init_db().
"""
from __future__ import annotations

import os
import contextlib
import sqlite3
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Path as PathParam
from pydantic import BaseModel, Field

# ponytail: gleiche Konstante wie im Frontend (src/copy.ts: ROUNDS_PER_GAME) —
# Falls driftet, ist es ein Spec-Bruch, nicht ein „Update diese Datei"-Fall.
ROUNDS_PER_GAME = 10
MIN_SUCHZEIT_MS = 500
MAX_SUCHZEIT_MS = 300_000
TOP_N = 10
ARRANGEMENTS = Literal["alphabetical", "mixed"]
DB_PATH = Path(os.environ.get("ABCGAP_DB_PATH", str(Path(__file__).parent / "state" / "scores.db")))

app = FastAPI(title="Einer fehlt API", version="1.0.0")


class ScoreIn(BaseModel):
    name: str = Field(min_length=1, max_length=32)
    anordnung: ARRANGEMENTS
    suchzeit_ms: int = Field(ge=MIN_SUCHZEIT_MS, le=MAX_SUCHZEIT_MS)
    fehlversuche: int = Field(ge=0, le=ROUNDS_PER_GAME)
    aufloesungen: int = Field(ge=0, le=ROUNDS_PER_GAME)


class SubmitOut(BaseModel):
    ok: bool
    id: int | None = None
    rang: int | None = None
    ist_in_top_10: bool = False
    grund: str | None = None


class BoardOut(BaseModel):
    entries: list[dict]


def _connect() -> sqlite3.Connection:
    # ponytail: eine Connection pro Prozess; FastAPI 1-worker-threading reicht
    # bei Spitzenlast 1 req/s. Pool erst bei echtem Concurrency-Druck.
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), isolation_level=None, timeout=5.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = FULL")
    conn.execute("PRAGMA busy_timeout = 5000")
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextlib.contextmanager
def _cursor():
    cur = app.state.db.cursor()
    try:
        yield cur
    finally:
        cur.close()


@app.on_event("startup")
def _startup() -> None:
    app.state.db = _connect()
    with _cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS score_entries (
              id              INTEGER PRIMARY KEY AUTOINCREMENT,
              name            TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 32),
              anordnung       TEXT    NOT NULL CHECK (anordnung IN ('alphabetical', 'mixed')),
              suchzeit_ms     INTEGER NOT NULL CHECK (suchzeit_ms BETWEEN 500 AND 300000),
              fehlversuche    INTEGER NOT NULL CHECK (fehlversuche    BETWEEN 0 AND 10),
              aufloesungen    INTEGER NOT NULL CHECK (aufloesungen    BETWEEN 0 AND 10),
              posted_at       TEXT    NOT NULL DEFAULT (datetime('now')),
              CHECK ((fehlversuche = 0) AND (aufloesungen = 0))
            )
        """)
        cur.execute("""
            CREATE INDEX IF NOT EXISTS score_toplist
              ON score_entries (anordnung, suchzeit_ms ASC, posted_at ASC)
        """)


@app.on_event("shutdown")
def _shutdown() -> None:
    conn = getattr(app.state, "db", None)
    if conn is not None:
        conn.close()


def _check_disk() -> None:
    # ponytail: lightweight sanity check, kein vollständiger health-endpoint —
    # der reicht für diese Last. Falls ein Mount ausfällt, weiß uvicorn es auch.
    if not DB_PATH.parent.is_dir():
        raise HTTPException(503, detail={"ok": False, "grund": "serverfehler"})


@app.post("/api/scores", response_model=SubmitOut, status_code=201)
def submit_score(score: ScoreIn) -> SubmitOut:
    _check_disk()
    if score.fehlversuche != 0 or score.aufloesungen != 0:
        # Submit erreicht uns nur, wenn isRecordEligible=True; wenn doch, lehnen wir
        # hart ab. Modell (b) aus #3: Server validiert aus Roh-Zählern.
        raise HTTPException(422, detail={"ok": False, "grund": "nicht_rekordfaehig"})
    with _cursor() as cur:
        try:
            cur.execute(
                """
                INSERT INTO score_entries (name, anordnung, suchzeit_ms,
                                           fehlversuche, aufloesungen)
                VALUES (?, ?, ?, 0, 0)
                """,
                (score.name, score.anordnung, score.suchzeit_ms),
            )
        except sqlite3.IntegrityError as err:
            # CHECK-Constraints haben zugeschlagen — Modell (b) lehnt uns schon
            # vorher ab, aber eine nachträgliche race-condition gibt's nicht.
            raise HTTPException(422, detail={"ok": False, "grund": str(err)}) from err
        new_id = cur.lastrowid
        cur.execute(
            """
            SELECT COUNT(*) AS rang FROM score_entries
            WHERE anordnung = ?
              AND (suchzeit_ms < ?
                   OR (suchzeit_ms = ? AND posted_at <= (SELECT posted_at
                                                          FROM score_entries
                                                          WHERE id = ?)))
            """,
            (score.anordnung, score.suchzeit_ms, score.suchzeit_ms, new_id),
        )
        rang = cur.fetchone()["rang"]
    return SubmitOut(
        ok=True,
        id=new_id,
        rang=rang,
        ist_in_top_10=rang <= TOP_N,
    )


@app.get("/api/leaderboard/{anordnung}", response_model=BoardOut)
def leaderboard(
    anordnung: ARRANGEMENTS = PathParam(...),  # noqa: B008 — FastAPI dep injection
) -> BoardOut:
    with _cursor() as cur:
        cur.execute(
            """
            SELECT name, suchzeit_ms FROM score_entries
            WHERE anordnung = ?
            ORDER BY suchzeit_ms ASC, posted_at ASC
            LIMIT ?
            """,
            (anordnung, TOP_N),
        )
        rows = cur.fetchall()
    return BoardOut(
        entries=[{"name": r["name"], "suchzeit_ms": r["suchzeit_ms"]} for r in rows],
    )


if __name__ == "__main__":  # pragma: no cover
    import sys
    print("Run via uvicorn app:app --host 127.0.0.1 --port 2627", file=sys.stderr)
