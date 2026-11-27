# pAIn-t

Zeichne und lass Gemini deine Zeichnung erraten. Ein KI-Ratespiel mit Live-Vermutungen. In der Akademie bewertet der Coach eine Zeichnung und streamt sein Feedback.

## Technologien und APIs

- **Frontend:** React, TypeScript, React Router, Vite
- **Backend:** Express (Node.js, `tsx`)
- **KI:** Google Gemini (Modell über `GEMINI_MODEL`)
- **Wortinfo:** öffentliche deutsche Wörterbuch-API, im Server mit Cache

Endpunkte des Servers:

| Methode | Pfad | Zweck |
|---|---|---|
| GET | `/api/health` | Statusprüfung |
| POST | `/api/guess` | Gemini rät eine Zeichnung |
| POST | `/api/coach` | Gemini bewertet eine Zeichnung, Antwort als NDJSON-Stream |
| GET | `/api/rounds` | gespeicherte Runden lesen |
| POST | `/api/rounds` | Runde speichern |
| GET | `/api/word-info` | Wortinfo mit Cache |

## Installation

```bash
npm install
cp .env.example .env   # GEMINI_API_KEY und GEMINI_MODEL eintragen
npm run dev            # Frontend (Vite)
npm run server         # Backend (Express)
```

Die `.env` enthält den API-Schlüssel und darf nicht committet werden. Die Datei `.env.example` zeigt, welche Variablen nötig sind:

- `GEMINI_API_KEY`: Schlüssel für die Gemini-API
- `GEMINI_MODEL`: Name eines unterstützten Gemini-Modells

Weitere Prüfungen:

```bash
npm run lint
npm run build
npm run test
```

## Aufgabenverteilung

Das Projekt wurde von zwei Personen umgesetzt: **Road2DevNull** und **KaCey Jay**.

- **Road2DevNull:** Hooks aus `App.tsx`, Ordnerstruktur, React Router, Akademie-Seite mit Bewertungspanel, Anwendungsidee, README, Aufräumen des Repositorys. Commits: Com1, Com3, Com5, Com7, Com9, Com10.
- **KaCey Jay:** externe REST-API für Wortinfo, KI-Funktion (Coach-Endpunkt, Prompt, Streaming), `.env.example`, Lint und QA. Commits: Com2, Com4, Com6, Com8.

Der Fortschritt der einzelnen Schritte steht in der Dokumentation des Projekts (Ordner `BUILD/` im Repository [KaCeyJay/pAIn-t](https://github.com/KaCeyJay/pAIn-t)).

## KI-Transparenz

| Bereich | Werkzeug | Zweck | Ergebnis |
|---|---|---|---|
| Spielfunktion | Google Gemini (`/api/guess`) | rät die gezeichnete Figur | Vermutungen werden live im Spiel angezeigt |
| Akademie | Google Gemini (`/api/coach`) | bewertet die Zeichnung mit Note, Stärken und Tipps | Feedback wird als NDJSON-Stream angezeigt |
| Entwicklung | GitHub Copilot (VS Code) | Vorschläge für Code, Tests und Dokumentation | jeder Schritt wurde mit Lint, Build und Tests geprüft und von Hand kontrolliert |

Die KI-Ausgaben sind nicht fehlerfrei. Die Note des Coaches ist eine Einschätzung und kein verlässliches Urteil.
