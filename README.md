# Interaktive 3D-Weihnachtskarte 2026

Eine performante, responsive Single-Page-Weihnachtskarte ohne Frameworks (reines HTML5, CSS3 & Vanilla JS) für GitHub Pages.

## Features
- **3D-Flip-Mechanik:** Zentrierte Karte im 5:7-Postkartenverhältnis mit sanfter 180°-Y-Achsen-Drehung per Klick, Tap oder Tastatur (`Enter` / `Leertaste`).
- **Desktop-3D-Tilt & Lichtschimmer:** Subtiler Maus-Tilt mit Glanzlicht-Effekt auf Desktop-Geräten (`@media (hover: hover)`) sowie dezente CSS-Sheen-Animation auf der Vorderseite.
- **Partikel-Effekte:** Tiefengestaffelter `<canvas>`-Schneefall im Hintergrund und goldener Sternen-/Glitzer-Burst vom Kartenrand beim Umdrehen.
- **Barrierefreiheit:** Respektiert `prefers-reduced-motion` (reduzierte Partikel und deaktivierte Bewegungseffekte).
- **URL-Personalisierung:** Optionaler Parameter `?name=Max` passt die Überschrift auf der Rückseite XSS-sicher zu `Frohe Weihnachten, Max!` an.

## Anpassung

### Texte & Absender
Alle Texte, Partikelzahlen und Effekte sind zentral im Objekt `CARD_CONFIG` am Anfang von `script.js` hinterlegt (inkl. `senderClosing` und `senderName`).

### Farben & Schriften
Alle Farb-Tokens, Schriften, Abrundungen und Flip-Geschwindigkeiten lassen sich über die CSS Custom Properties im `:root`-Block in `style.css` anpassen.

### Personalisierung per Link
- Standard: `https://domjek.github.io/weihnachten-2026/`
- Personalisiert: `https://domjek.github.io/weihnachten-2026/?name=Max`

## GitHub Pages aktivieren
1. Änderungen committen und nach `origin main` pushen.
2. Auf GitHub im Repository unter **Settings → Pages** unter **Build and deployment** als Source **Deploy from a branch** auswählen.
3. Branch **`main`** und Ordner **`/ (root)`** wählen und speichern.
4. Nach ca. 1–2 Minuten ist die Karte unter `https://domjek.github.io/weihnachten-2026/` erreichbar.
