# Maios Werkstatt für VS Code

Programmieren und Schreiben für Maios, mit Gratis-Modellen aus der Cloud oder auf dem Laptop. Dieselbe Werkstatt wie in der App, als Seitenleiste.

## So geht es

- **Links in der Leiste auf das M** (oder `Alt+M`): Auftrag schreiben, Eingabetaste, fertig. Mit `@` holst du eine Datei oder ein Produkt dazu.
- **Code markieren und `Alt+M`**: Die Stelle liegt dem nächsten Auftrag bei. Mit der rechten Maustaste gibt es auch „Erklären lassen“ und „Fehler suchen lassen“.
- **Rot unterstrichen?** Glühbirne, dann „Von Maios beheben lassen“.
- **Vorschau** (Auge oben in der Seitenleiste): Stelle antippen, die geändert werden soll.
- **Etwas ganz anderes bauen?** Die Werkstatt arbeitet in jedem Ordner, den du in VS Code öffnest. „Maios: Neues Projekt“ (`F1`) legt einen neuen an.
- **Git:** Der Stern über der Commit-Nachricht schreibt sie für dich.
- **Unten rechts** schaltest du zwischen Auto, Cloud und Laptop um.
- **Im Chat von VS Code** gehen dieselben Modelle, ohne Anmeldung bei GitHub: in der Seitenleiste oben rechts auf „Modelle“, ganz unten auf „Chat mit diesen Modellen öffnen“. Einmal genügt. Dort gelten die Regeln von VS Code, nicht die von unten: Vor Kasse, Preisen und Rechtstexten fragt er nicht eigens nach. Zugangsdaten macht die Werkstatt auch dort unkenntlich. Je Frage gehen rund 44.000 Token hinaus, das Kontingent ist also schneller leer. „Maios Laptop“ schafft dort nur „Ask“, nicht „Agent“.

Ist die App „Maios Werkstatt“ auf dem Rechner, kommen Modelle und Schlüssel von dort, auch wenn ihr Fenster zu ist. Ohne die App trägst du einen kostenlosen Schlüssel direkt hier ein.

Steht hinter dem M nur „VS Code hält diesen Ordner noch für fremd“: auf „Ordner freigeben“ und dort auf „Trust“ klicken. Das ist einmal je Ordner nötig.

Steht dort „Windows schützt diesen Ordner“: Windows lässt Programme, die es nicht kennt, in „Dokumente“ nichts ändern. „In den neuen Ordner bringen“ legt das Projekt nach `Projekte` in deinem Benutzerordner, und VS Code öffnet es dort. Der alte Ordner bleibt, wie er ist.

## Was die Werkstatt nie macht

- Zugangsdaten wie die `.env` lesen.
- Kasse, Preise, Gutscheine, Anmeldung oder Rechtstexte ändern, ohne dass du die Änderung gesehen und erlaubt hast.
- Auf `main` speichern oder etwas live stellen.

Vor jeder Änderung merkt sie sich den alten Stand. Jede Änderung lässt sich einzeln zurücknehmen und auch wiederherstellen.
