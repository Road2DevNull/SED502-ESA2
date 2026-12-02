# Reflexionsbericht ESA 2 – pAIn-t

## Welche Idee haben wir gewählt und warum?

Wir haben pAIn-t als Zeichenspiel weiterentwickelt. Eine Person zeichnet ein deutsches Wort, Gemini versucht es zu erraten. Für ESA 2 wollten wir die KI nicht nur als Gegenspielerin einsetzen. Mit der **Bot Ross Paint Academy** haben wir deshalb eine zweite Aufgabe ergänzt: Wir können frei mit der Maus malen und bekommen von Gemini eine Note, Stärken und konkrete Tipps. So hat die KI im Spiel und beim Üben einen nachvollziehbaren Zweck.

Die drei Ansichten – Raten, Verlauf und Akademie – machen daraus mehr als eine einzelne KI-Demo. Die Anwendung richtet sich an Menschen, die gern kleine Zeichenspiele spielen, und an Einsteigerinnen und Einsteiger, die das Malen mit der Maus üben möchten. Gerade mit der Maus zu zeichnen ist nicht besonders einfach. Ein freundliches, konkretes Feedback kann dabei helfen, trotzdem weiterzumachen.

## Welche technische Entscheidung war für uns am schwierigsten?

Zu Beginn steckte ein großer Teil der Anwendung in `App.tsx`. Wir haben die Logik schrittweise in Custom Hooks, Seiten und Komponenten aufgeteilt und mit React Router drei Ansichten eingerichtet. Dadurch sind die Zuständigkeiten klarer, und wir können wichtige Abläufe auch ohne vollständigen Browser testen.

Eine besondere Herausforderung war der Datenvertrag zwischen Gemini, Backend und Oberfläche. Die Antworten des Coaches sind länger als ein Satz und sollen während der Generierung sichtbar werden. Deshalb überträgt das Backend die Note zuerst als eigenes NDJSON-Event und danach den Feedbacktext in weiteren Events. Der Client prüft die empfangenen Daten, bevor er sie anzeigt. Fehler vor dem Start des Streams und Fehler währenddessen werden unterschiedlich behandelt.

Auch die externen Datenquellen brauchten mehr als einen einfachen `fetch`-Aufruf: Die Wortvorschläge kommen von einer öffentlichen Wort-API. Zusätzlich fragen wir beim deutschen Wiktionary Wortart, Definition und – wenn vorhanden – ein Beispiel ab. Für diese Anfragen gibt es Lade- und Fehlerzustände; für die Wortauswahl sind Ersatzwörter vorhanden. Den Gemini-Schlüssel halten wir im Backend und nicht im Frontend.

## Welche Ressourcen und KI-Werkzeuge haben wir eingesetzt?

Wir haben die ESA-Angabe und die Dokumentation der verwendeten Technologien als Orientierung genutzt. GitHub Copilot unterstützte uns bei Strukturvorschlägen, der Aufteilung in Hooks und Seiten, bei der Fehlersuche und bei Tests. Wir haben die Vorschläge geprüft und angepasst, statt sie ungeprüft zu übernehmen. Änderungen haben wir mit Linting, Build und Vitest kontrolliert und die Anwendung zusätzlich im Browser getestet.

Zur Laufzeit verwenden wir Google Gemini sowohl für die Rateversuche als auch für die Bewertung in der Akademie. Das Modell wird über eine Umgebungsvariable festgelegt. Bei der Entwicklung war für uns wichtig, dass die KI-Funktionen zur Anwendung passen: Gemini soll nicht einfach chatten, sondern Zeichnungen erkennen oder beim Üben hilfreiches Feedback geben.

## Was hat nicht wie geplant funktioniert?

Die öffentliche Wort-API war nicht immer zuverlässig und lieferte bei einem Test doppelte Vorschläge. Mit Ersatzwörtern bleibt die Runde trotzdem spielbar. Die Wiktionary-Abfrage liefert außerdem nicht für jedes Wort einen Eintrag. Deshalb muss die Oberfläche auch mit fehlenden Wortinfos und vorübergehenden API-Fehlern umgehen können.

Beim Lighthouse-Test erreichten Accessibility, Best Practices und SEO in den geprüften Ansichten 100 Punkte. Bei Performance blieb eine Lücke: Die dokumentierten Werte lagen am Desktop je nach Seite bei 97 bis 99 und mobil bei 85 bis 93. Unsere Messungen deuteten auf das erste Layout und die JavaScript-Ausführung hin. Ein getesteter Austausch der Symbol-Glyphen durch SVG verbesserte die Messwerte nicht verlässlich; wir haben diese Änderung daher nicht übernommen. Die Performance bleibt ein offener Punkt für ESA 3.

Die Aufgabenbereiche waren zwischen uns aufgeteilt und die Arbeit ist in Commits nachvollziehbar:

| Person | Änderungen |
|---|---|
| **KaCey Jay** | `useGuesser` und Ordnerstruktur; React Router, Verlauf und Wortauswahl; Zeichenfläche der Akademie; Ratepanel, Layout und spätere Überarbeitung der Anwendung. |
| **Road2DevNull** | Projektgrundgerüst; Express-Backend und Gemini-Rateendpunkt; Wortinfos; deutsche Texte und Fehlerzuordnung; Coach-Endpunkt und Bewertungspanel; README und Reflexion. |

Eine Übersicht der einzelnen Commits mit Datum und Inhalt steht in der [README](./README.md#commit-übersicht).

## Was nehmen wir für das nächste Projekt mit?

Wir würden die Datenformate zwischen Backend und Frontend gleich zu Beginn festlegen und Änderungen daran gemeinsam abstimmen. Außerdem würden wir Lighthouse und die Prüfung auf mobilen Geräten früher in den Ablauf aufnehmen. So könnten wir Performance und Touch-Zielgrößen angehen, bevor die übrige Oberfläche fertig ist. Für die Zusammenarbeit möchten wir feste gegenseitige Reviews und regelmäßige Abgleiche zum Umfang der Aufgaben einplanen.
