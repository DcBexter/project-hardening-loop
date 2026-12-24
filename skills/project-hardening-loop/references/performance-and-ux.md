# Performance & UI/UX — Audit-, Optimierungs- & Beleg-Protokoll

Diese beiden Dimensionen haben **höchste Priorität**. Eine Optimierung gilt erst als abgeschlossen, wenn sie **gemessen bzw. sichtbar getestet** und mit Belegen dokumentiert ist.

---

## 1. Cross-Platform-Performance

### Prüf- und Optimierungsbereiche

1. **Startup & Time-to-Interactive / First Response**
   - Lazy Loading für schwere Module, Routen, Plugins und Assets.
   - Blockierende Initialisierungen aus dem kritischen Pfad entfernen; parallele I/O-Operationen nutzen.
2. **Laufzeit, CPU & Algorithmik**
   - Hot Paths profilen statt raten (CPU-Profiler, Flamegraphs, Micro-Benchmarks).
   - N+1-Queries, unnötige Re-Renders, wiederholte Allokationen, synchrone I/O auf dem Main/UI-Thread und quadratische Schleifen auf großen Datenmengen eliminieren.
   - Geeignete Datenstrukturen, Memoization/Caching mit klarer Invalidierung und Streaming für große Datenmengen einsetzen.
3. **Speicher & Ressourcen (Low-End- & High-End-Systeme)**
   - Memory-Leaks prüfen (Listener, Timer, Subscriptions, offene File-Handles, unbegrenzte Caches).
   - Peak-RAM-Verbrauch messen; große Dateien/Streams chunked verarbeiten.
4. **Netzwerk, Assets & Build-Größe**
   - Bundle-/Binary-Größe analysieren, Tree-Shaking sicherstellen, ungenutzte Dependencies entfernen.
   - Assets komprimieren (moderne Bildformate, Fonts subsetten, Gzip/Brotli), HTTP-Caching & Request-Deduplizierung nutzen.
5. **Cross-Platform-Verhalten**
   - Plattformunterschiede bei Dateisystem (Pfadtrenner, Case-Sensitivity, Rechte, Symlinks), Line-Endings, Prozess-Spawning, GPU/Software-Rendering, High-DPI und unterschiedlichen CPU-Architekturen (x64/arm64) prüfen.
   - Wo native Plattformen nicht lokal verfügbar sind, über CI-Matrix (`ubuntu-latest`, `windows-latest`, `macos-latest`) oder Container/Emulation absichern und das Ergebnis dokumentieren.

### Pflichtbelege für Performance

- **Immer im Release-/Produktions-Build messen:** Alle Benchmarks und Speicher-/Startup-Messungen laufen **zwingend gegen das echte Release-/Produktions-Artefakt** (z. B. `cargo build --release`, Production-Bundle, optimiertes Binary) — **niemals** im Debug- oder Test-Profil.
- **Vorher/Nachher-Tabelle** mit exakten Kommandos, Build-Profil, Umgebung (OS, CPU, Runtime-Version) und reproduzierbaren Metriken:
  - Cold/Warm Startup Time
  - Kritische Operationen (p50 / p95 / Durchsatz)
  - Peak Memory Usage
  - Bundle-/Binary-Größe & Build-Dauer
  - Bei Web-Apps zusätzlich: Core Web Vitals (LCP, INP, CLS) / Lighthouse- oder DevTools-Trace-Werte.

---

## 2. Klares User Interface & klare UX

Wähle den zutreffenden Pfad (bei hybriden Projekten alle zutreffenden Pfade):

### A) Web-, Desktop- & Mobile-UIs

- **Visuelle Hierarchie & Klarheit:** Ein klares primäres Ziel pro Screen, ruhiges Layout, konsistente Abstände, lesbare Typografie, keine überladenen Controls oder visueller Lärm.
- **Zustände vollständig gestaltet:**
  - Default State
  - Loading / Skeleton / Progress State (kein eingefrorenes UI)
  - Empty State (mit hilfreicher nächster Aktion)
  - Error State (verständliche Ursache + konkreter Lösungsweg, keine rohen Stacktraces)
  - Offline / Slow-Network State (falls relevant)
- **Interaktion & Feedback:** Sofortiges visuelles Feedback auf Aktionen, sichere Bestätigungen bei destruktiven Aktionen (oder Undo), sinnvolle Defaults, konsistente Tastaturkürzel.
- **Accessibility (WCAG AA Minimum):**
  - Ausreichender Farbkontrast, sichtbare Focus-States, vollständige Tastaturbedienbarkeit, semantische HTML/Native-Rollen, ARIA-Labels nur wo nötig, sinnvolle Fehlermeldungen an Formularfeldern, respektiertes `prefers-reduced-motion`.
- **Responsive & Multi-Umgebung:**
  - Prüfe Desktop (z. B. 1440×900), Tablet (768×1024) und Mobile (390×844) sowie Light & Dark Mode (falls vorhanden) und Zoom/Textskalierung (bis 200 %).
  - Keine horizontalen Overflows, abgeschnittenen Labels oder überlappenden Elemente.

### B) CLI- & Developer-Tools

- **Klare Befehlsstruktur:** Konsistente Subcommands, sprechende Flags (`--help`, `--version`, `--json`/`--quiet`/`--verbose`), sinnvolle Defaults.
- **Lesbare Ausgaben:** Strukturierte Tabellen/Zusammenfassungen, Fortschrittsanzeige bei längeren Läufen, automatische Erkennung von Non-TTY/Pipes (`NO_COLOR` respektieren).
- **Hilfreiche Fehler:** Klare Fehlerursache, korrekter Exit-Code (ungleich 0), konkreter Hinweis zur Behebung.

### Pflichtbelege für UI/UX

Der Agent **testet die echte Anwendung selbst** (Browser-Automation/DevTools, App-Start, Integrationstests, echte CLI-Aufrufe) und liefert Belege:

1. **Visuelle / Funktions-Nachweise:**
   - Web/Desktop/Mobile: Screenshots oder DOM/Accessibility-Snapshots für jede getestete Ansicht, jeden Viewport (Desktop/Tablet/Mobile), Light/Dark Mode sowie Loading-, Empty- und Error-States.
   - CLI: Reale Ausführungs-Transkripte für `--help`, Standard-Flows, Fehlerfälle, Pipe/Non-TTY-Verhalten und Exit-Codes.
2. **Interaktions-Protokoll:**
   - Liste aller real durchgeklickten bzw. ausgeführten User-Journeys (inkl. Tastaturnavigation und Edge Cases) mit Ergebnis (`PASS` + Belegpfad/Log).
3. **Konsole & Logs sauber:**
   - Nachweis über 0 Console-Errors, 0 Unhandled Rejections und 0 Layout-/Hydration-Warnings während aller getesteten Flows.
