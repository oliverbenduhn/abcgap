// Anbindung an die globale Bestenliste (`backend/app.py`).
// Schlanker Wrapper: GET/POST gegen `/api/*` über das Spiel-Origin (Reverse-Proxy).
// Keine Bibliotheken — `fetch` ist überall da, wo das Spiel läuft.
import type {LeaderboardView} from './leaderboard';
import type {Arrangement} from './partie';

export type LeaderboardEntryPayload = {
  name: string;
  suchzeit_ms: number;
};

export type SubmitPayload = {
  name: string;
  anordnung: Arrangement;
  suchzeit_ms: number;
  fehlversuche: number;
  aufloesungen: number;
};

export type SubmitResponse = {
  ok: true;
  id: number;
  rang: number;
  ist_in_top_10: boolean;
};

export type ApiError =
  | {kind: 'offline'}
  | {kind: 'http'; status: number; grund?: string}
  | {kind: 'network'};

// ponytail: keine Retry-Strategie, kein Timeout-Override — die einfache Variante
// reicht. Bei längeren Timeouts (z. B. > 5 s) lohnt AbortController + Retry.
async function fetchJson<T>(
  url: string,
  init?: RequestInit,
): Promise<{ok: true; data: T} | {ok: false; error: ApiError}> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      let grund: string | undefined;
      try {
        // Backend hat zwei 422-Formen: unsere eigene {detail:{grund}}
        // (nicht_rekordfaehig / serverfehler) und FastAPIs pydantic-default
        // {detail:[{loc,msg,...}]} (Name zu lang, Zeit außerhalb 500–300000 ms).
        // Beide parsen, damit die UI dem User den echten Grund zeigt statt
        // nur "Eintrag nicht möglich".
        const body = (await response.json()) as
          | {detail?: {grund?: string} | Array<{msg?: string; loc?: unknown[]}>}
          | undefined;
        const detail = body?.detail;
        if (detail && !Array.isArray(detail) && detail.grund) {
          grund = detail.grund;
        } else if (Array.isArray(detail) && detail[0]?.msg) {
          grund = detail[0].msg;
        }
      } catch {
        // Antwort war kein JSON — wir melden nur den Status.
      }
      return {
        ok: false,
        error: {kind: 'http', status: response.status, grund},
      };
    }
    const data = (await response.json()) as T;
    return {ok: true, data};
  } catch (err) {
    const offline =
      typeof navigator !== 'undefined' && navigator.onLine === false;
    if (offline) return {ok: false, error: {kind: 'offline'}};
    return {ok: false, error: {kind: 'network'}};
  }
}

export async function fetchLeaderboard(): Promise<
  {ok: true; view: LeaderboardView} | {ok: false; error: ApiError}
> {
  const [a, m] = await Promise.all([
    fetchJson<{entries: LeaderboardEntryPayload[]}>(
      '/api/leaderboard/alphabetical',
    ),
    fetchJson<{entries: LeaderboardEntryPayload[]}>(
      '/api/leaderboard/mixed',
    ),
  ]);
  if (!a.ok) return {ok: false, error: a.error};
  if (!m.ok) return {ok: false, error: m.error};
  return {
    ok: true,
    view: {
      alphabetical: a.data.entries.map((e) => ({
        name: e.name,
        suchzeitMs: e.suchzeit_ms,
      })),
      mixed: m.data.entries.map((e) => ({
        name: e.name,
        suchzeitMs: e.suchzeit_ms,
      })),
    },
  };
}

export async function submitScore(
  payload: SubmitPayload,
): Promise<{ok: true; data: SubmitResponse} | {ok: false; error: ApiError}> {
  return fetchJson<SubmitResponse>('/api/scores', {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(payload),
  });
}
