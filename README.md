# 🎨 pAIn-t

**Du zeichnest. Die KI rät!**

pAIn-t ist ein KI-gestütztes Zeichenspiel. Spielende zeichnen ein deutsches Wort, und Google Gemini versucht zu erraten, was gezeichnet wurde.

Wähle ein Wort, fang an zu zeichnen und sieh zu, wie Gemini live rät. Gib Feedback, wenn die KI nahe dran ist, lehne falsche Antworten ab oder bestätige eine richtige Vermutung.

## 🎯 Projektbeschreibung

pAIn-t ist eine Webanwendung mit drei Seiten:

- **Raten** (`/`): Wähle ein deutsches Wort, sperre es, zeichne es und sieh zu, wie Gemini live rät.
- **Verlauf** (`/history`): Durchsuche abgeschlossene Runden mit deiner Zeichnung und den Vermutungen von Gemini.
- **Bot Ross Paint Academy** (`/academy`): Lerne, mit der Maus zu malen. Male frei, danach bewertet Gemini dein Bild und gibt Tipps.

**Zielgruppe:** Menschen, die gern lockere Zeichenspiele spielen, und Einsteiger, die mit der Maus malen üben und Feedback zu ihrem Werk wollen.

**Idee der Anwendung:** Die App verbindet ein Ratespiel mit einem Malkurs. Die KI ist Gegenspielerin (sie rät, was du gezeichnet hast) und Lehrerin (sie bewertet dein Bild). So unterstützt eine Technologie Spiel und Lernen.

## ✨ Funktionen

- 🎲 **Zufällige Wortauswahl** – Wähle aus fünf zufällig erzeugten deutschen Wörtern oder würfle neue Vorschläge.
- 🔒 **Wort sperren** – Sperre dein gewähltes Wort für die laufende Runde.
- 🖌️ **Zeichenfläche** – Zeichne mit Pinsel, Farben und Radierer.
- 🤖 **KI-Rateversuche** – Google Gemini analysiert dein Bild in regelmäßigen Abständen und streamt die Antwort live (NDJSON).
- 💬 **Interaktives Feedback** – Markiere Vermutungen als falsch, nahe dran oder richtig.
- 🏆 **Erkennung des Gewinns** – Treffer werden automatisch erkannt, oder du bestätigst eine richtige Vermutung selbst.
- 📜 **Rundenverlauf** – Abgeschlossene Runden mit Zeichnung und Vermutungen werden lokal gespeichert.
- ⚙️ **Eigener Systemprompt** – Gemini wird über eine separate Textdatei gesteuert.

## 🛠️ Technologien und APIs

| Technologie | Zweck |
|---|---|
| React | Frontend |
| TypeScript | Anwendungslogik |
| Vite | Entwicklungs- und Build-Werkzeug |
| HTML Canvas | Zeichenfläche |
| Node.js + Express | Backend-API |
| React Router | Seitennavigation (`/`, `/history`, `/academy`) |
| Google Gemini API | KI-Bilderkennung und Feedback zur Zeichnung |
| random-word-api (öffentliche REST-API) | Zufällige deutsche Wortvorschläge |
| Deutsches Wiktionary (MediaWiki-API) | Wortart, Bedeutung und gegebenenfalls Beispiel zum gewählten Wort |
| JSON-Dateien | Lokaler Rundenverlauf |
| Vitest und Testing Library | Automatisierte Tests für Hooks, Komponenten und Serverlogik |
| ESLint | Prüfung des Codes |

Die Wortvorschläge werden direkt über die [random-word-api](https://random-word-api.herokuapp.com/) geladen. Die Wortinfos ruft das Backend über die [MediaWiki-API des deutschen Wiktionarys](https://de.wiktionary.org/w/api.php) ab. Die [Google Gemini API](https://ai.google.dev/) wird ebenfalls über das Backend angesprochen.

## 🚀 Installation

### Voraussetzungen

- Node.js und npm
- Ein Google-Gemini-API-Schlüssel

### Einrichtung

Repository klonen und Abhängigkeiten installieren:

```bash
git clone https://github.com/Road2DevNull/SED502-ESA2.git
cd SED502-ESA2
npm install
```

Kopiere `.env.example` nach `.env` im Projektstammordner und trage deine eigenen Werte ein. Committe `.env` niemals:

```env
GEMINI_API_KEY=dein_api_schluessel
GEMINI_MODEL=dein_unterstuetztes_gemini_modell
```

Backend starten (Port 3001, nötig für Rateversuche, Coach-Feedback und Verlauf):

```bash
npm run server
```

Frontend in einem zweiten Terminal starten:

```bash
npm run dev
```

Öffne die von Vite angezeigte lokale URL. Rateversuche und Coach-Feedback erscheinen live, während Gemini antwortet (NDJSON-Streaming).


## 🎮 So wird gespielt

1. Wähle eines von fünf zufälligen deutschen Wörtern.
2. Zeichne das gewählte Wort auf der Zeichenfläche.
3. Gemini analysiert die Zeichnung und schlägt mögliche Antworten vor.
4. Gib Feedback, damit Gemini seine Vermutungen verfeinert.
5. Schließe die Runde ab, sobald Gemini die Antwort findet.
6. Sieh dir abgeschlossene Runden im Verlauf an.

## 🔐 Datenschutz

- Der Gemini-API-Schlüssel wird im Backend gespeichert.
- Zeichnungen werden zur Bildanalyse an Google Gemini gesendet.
- Abgeschlossene Runden werden lokal als JSON-Dateien und Bilder gespeichert.
- Lokale Daten und Umgebungsdateien dürfen nicht in Git committet werden.

## 📌 Projektstatus

**In Arbeit**

pAIn-t ist ein experimentelles Projekt zu interaktivem KI-Spiel, visueller Erkennung und Mensch-KI-Feedback.

## 👥 Aufgabenverteilung

Die Gruppe besteht aus zwei Personen. Die folgende Übersicht fasst die Beiträge anhand der Commit-Historie zusammen; spätere Änderungen können von beiden Personen weiterbearbeitet worden sein.

| Person | Beiträge laut Commits |
|---|---|
| **KaCey Jay** | `useGuesser` und Ordnerstruktur; React Router, Verlauf und Wortauswahl; Zeichenfläche und Werkzeugleiste der Akademie; Ratepanel; Layout und spätere Überarbeitung von Hooks, Komponenten, Backend und Tests. |
| **Road2DevNull** | Projektgrundgerüst mit Lint und `.env.example`; Express-Backend und Gemini-Rateendpunkt; Wortinfo-API und Oberfläche; deutsche Texte und Fehlermeldungen; Coach-Endpunkt, Bewertungspanel und Streaming; README und Reflexion. |

### Commit-Übersicht

Stand: 02.12.2026. Datum und Uhrzeit entsprechen den Autorendaten der Commits (MEZ). Die Übersicht zeigt die vorhandene Historie bis einschließlich der Reflexion.

| Datum und Uhrzeit | Commit | Autor | Inhalt |
|---|---|---|---|
| 23.11.2026, 22:55 | `482869a` | Road2DevNull | Vite-, React- und TypeScript-Grundgerüst mit Lint und `.env.example` angelegt. |
| 24.11.2026, 19:25 | `6da25fb` | KaCey Jay | `useGuesser` und Seiten- und Komponentenstruktur ausgelagert. |
| 24.11.2026, 19:40 | `10ef05e` | Road2DevNull | Express-Server und Gemini-Rateendpunkt ergänzt. |
| 25.11.2026, 07:03 | `7ba03fd` | KaCey Jay | React Router, Verlaufsseite und Wortauswahl-Hook ergänzt. |
| 25.11.2026, 21:21 | `28d53b7` | Road2DevNull | Wortinfo-Proxy mit Cache und Anzeige hinzugefügt. |
| 26.11.2026, 07:14 | `8770757` | KaCey Jay | Zeichenfläche mit Pinseln und Farben für die Akademie ergänzt. |
| 26.11.2026, 07:38 | `6d29a9b` | KaCey Jay | Fehlende Darstellung der Zeichenfläche auf der Rateseite behoben. |
| 26.11.2026, 23:07 | `4d82acc` | Road2DevNull | Deutsche Oberflächentexte und Fehlerzuordnung ergänzt. |
| 27.11.2026, 07:10 | `bd91faa` | KaCey Jay | Styles für Layout, Navigation und Komponenten ergänzt. |
| 27.11.2026, 07:36 | `c583922` | KaCey Jay | Gemini-Ratepanel mit Anfragen an `/api/guess` ergänzt. |
| 27.11.2026, 23:51 | `33f74d1` | Road2DevNull | Coach-Endpunkt mit Prompt und NDJSON-Streaming ergänzt. |
| 28.11.2026, 00:35 | `3c21669` | Road2DevNull | Bewertungspanel mit gestreamtem Coach-Feedback und README ergänzt. |
| 28.11.2026, 00:44 | `20ba600` | Road2DevNull | README aktualisiert. |
| 28.11.2026, 01:27 | `9b85ea2` | Road2DevNull | Stylesheet für das Coach-Panel ergänzt. |
| 28.11.2026, 20:40 | `2bcba8f` | KaCey Jay | Hooks, Assets, Styles, Komponenten und weitere Anwendungsteile überarbeitet. |
| 02.12.2026, 19:28 | `28f1652` | Road2DevNull | Reflexionsbericht hinzugefügt. |

## 🤖 KI-Einsatz

| Werkzeug | Zweck | Ergebnis |
|---|---|---|
| Google Gemini API (Laufzeit) | Erkennt Zeichnungen und rät auf der Rateseite. Das Modell wird über `GEMINI_MODEL` gesetzt. | Funktioniert. Vermutungen erscheinen live während einer Runde. |
| Google Gemini API (Akademie-Coach) | Bewertet Bilder der Akademie und liefert Note, Stärken und Tipps. | Funktioniert. Ende-zu-Ende gegen den echten Endpunkt `/api/coach` geprüft. Antwort wird als NDJSON gestreamt. |
| GitHub Copilot (Entwicklungsassistent) | Half bei der Umstrukturierung von `App.tsx` in Hooks, Seiten und Komponenten, bei ESLint-Fehlern und bei Browsertests. | Jede KI-unterstützte Änderung wurde geprüft mit `npm run lint`, `npm run build` und manuellen Browsertests. |

## 📄 Lizenz

Noch keine Lizenz festgelegt.