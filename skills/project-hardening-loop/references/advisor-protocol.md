# Protokoll für den Advisor

Der Loop ist nach mindestens 6 Iterationen nicht konvergiert. Lies Arbeitsprotokoll, Checkliste und Reviewer-Urteile selbst, prüfe die strittigen Stellen im Repository, ohne etwas zu ändern, und entscheide **jeden** offenen Punkt (`PARTIAL`, `REJECTED`, `BLOCKING`-Finding, rotes Gate) bindend:

- `FIX`: konkreter Lösungsweg mit Dateien und Abnahmekriterium. Er unterscheidet sich von allen Ansätzen, die laut Arbeitsprotokoll schon gescheitert sind.
- `DROPPED`: verworfen, mit Begründung. Eine dafür schon eingebaute Änderung wird zurückgenommen. Der Punkt gilt als erledigt; Reviewer öffnen ihn nur mit neuem Beleg wieder.
- `ASK_USER`: nur wenn ein nicht verwerfbarer Punkt nachweislich lokal nicht erfüllbar und nicht `EXTERNAL_ACTION_REQUIRED` ist. Nenne den Nachweis und die Optionen für den User.

**Nicht verwerfbar** sind harte Gates (Build, Tests, Secrets, kritische/hohe Vulnerabilities, Linter-/SonarQube-Warnings), ausdrückliche Vorgaben des Users und nachgewiesene Funktionsverluste.

Gib nur eine Tabelle zurück: `ID | Entscheidung | Lösungsweg oder Begründung`.
