# Backend — Setup

FastAPI + SQLite für die globale Bestenliste. Wird vom Frontend (Port 2625) per Reverse-Proxy über `/api/*` (Port 2627) angesprochen.

## Installations-Schritte (auf dem Host)

```sh
# 1) Datenverzeichnis anlegen
mkdir -p /home/oliver/abcgap/backend/state
chown oliver:oliver /home/oliver/abcgap/backend/state

# 2) Virtualenv + Dependencies
python3 -m venv /home/oliver/abcgap/backend/.venv
/home/oliver/abcgap/backend/.venv/bin/pip install -r /home/oliver/abcgap/backend/requirements.txt

# 3) systemd-Unit installieren
sudo install -m 0644 /home/oliver/abcgap/deploy/abcgap-api.service /etc/systemd/system/abcgap-api.service
sudo systemctl daemon-reload
sudo systemctl enable --now abcgap-api.service

# 4) Verifizieren
sleep 1
systemctl is-active abcgap-api.service   # → active
curl -sI http://127.0.0.1:2627/api/leaderboard/alphabetical | head -3   # → HTTP/1.1 200 OK
```

## Reverse-Proxy-Anbindung (auf dem Reverse-Proxy-Host)

Das Frontend läuft auf `:2625`, die API auf `:2627`. Der Reverse-Proxy (z. B. nginx auf einer zweiten Maschine oder auf diesem Host) muss zwei `location`-Blöcke haben:

```nginx
location / { proxy_pass http://127.0.0.1:2625; }       # statisches Frontend (PWA)
location /api/ { proxy_pass http://127.0.0.1:2627; }    # Backend-API
```

Caddyfile-Form (falls Caddy auf diesem Host aktiv wäre):

```
abc.obxy.de {
  reverse_proxy 127.0.0.1:2625
  reverse_proxy /api/* 127.0.0.1:2627
}
```

## Endpoints

- `POST /api/scores` — siehe Contracts in [#5](https://github.com/oliverbenduhn/abcgap/issues/5).
- `GET  /api/leaderboard/{anordnung}` — Top-10 für `alphabetical` oder `mixed`.

## Schema-Reset (z. B. nach kaputten Test-Daten)

```sh
sudo systemctl stop abcgap-api.service
rm -f /home/oliver/abcgap/backend/state/scores.db*    # löscht WAL/SHM-Files gleich mit
sudo systemctl start abcgap-api.service                # startup-Handler erzeugt die Tabelle frisch
```

## Backup

Nicht `cp scores.db` benutzen — verliert WAL-Einträge. Stattdessen `sqlite3 .backup` (siehe Issue #7). Für diese Last reicht `cron`-Eintrag mit `sqlite3 /home/oliver/abcgap/backend/state/scores.db ".backup /var/backups/abcgap/scores-$(date +%F).db"` — nicht Teil dieser Lieferung; gehört in den Host-Agent-Auftrag.
