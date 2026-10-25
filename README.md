# Rezepte

Private Rezeptsammlung als statische Seite (HTML, CSS, Vanilla JS). Keine Abhängigkeiten, kein Build.

## Lokal ansehen

```
python3 -m http.server 8000 --directory ~/Sites2/rezepte
```

Dann http://localhost:8000 öffnen. Als `file://` funktioniert die Seite nicht, weil der Browser `fetch()` auf lokale Dateien blockiert.

## Rezept hinzufügen

Neues Objekt in `rezepte.json` eintragen:

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ja | URL-Kürzel, klein, mit Bindestrichen |
| `titel` | ja | |
| `portionen` | ja | Grundmenge, auf die sich die Zutaten beziehen |
| `zutaten` | ja | Liste aus `menge` (Zahl oder `null`), `einheit`, `name`, optional `vorrat: true` und `gruppe` (z. B. "Rahmsoße") |
| `schritte` | ja | Liste der Arbeitsschritte, oder bei Gruppen eine Liste aus `{ "gruppe": …, "schritte": [...] }` |
| `quelle` | ja | `name` und optional `url` der Original-Rezeptseite, z. B. `{ "name": "Chefkoch", "url": "https://…" }`. Ohne `url` erscheint nur der Name. Optional `video` für ein zugehöriges Video. |
| `tags` | nein | für den Filter in der Übersicht |
| `passtZu` | nein | Beilagen- oder Kombi-Hinweis |
| `notizen` | nein | Erfahrungen, Abweichungen |

Die Einkaufsliste addiert Zutaten mit gleichem `name` und gleicher `einheit`. Zutaten mit `vorrat: true` erscheinen unter "Vorrat prüfen".

## Veröffentlichen

GitHub Pages: Settings → Pages → Branch `main`, Ordner `/ (root)`. Die Seite ist öffentlich.
