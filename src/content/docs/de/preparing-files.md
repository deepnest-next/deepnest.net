---
title: SVG- und DXF-Dateien vorbereiten
description: Bereite saubere SVG- und DXF-Dateien vor, stelle Einheiten und Skalierung ein und behebe typische Importprobleme in deepnest-next.
order: 2
---

Saubere Vektorgeometrie und passende Einheiteneinstellungen verhindern Skalierungsfehler und unplatzierte Teile beim Nesting. Mit dieser Anleitung bereitest du SVG- und DXF-Dateien vor dem Import vor und löst häufige Probleme schnell.

## Saubere Konturen vorbereiten

Zeichne jedes Teil in deinem CAD- oder Vektorprogramm als geschlossene Außenkontur. Entferne Beschriftungen, Bemaßungen, Schriftfelder und verstreute Linien, bevor du die SVG- oder DXF-Datei speicherst. Lege ein eigenes äußeres Rechteck in deiner Materialgröße an, wenn du es nach dem Import über **Sheet** als Platte markieren möchtest. Lösche doppelt übereinanderliegende Konturen, damit jede Form einmal importiert wird.

## Einheiten und Skalierung in Settings einstellen

Öffne **Settings** vor dem Import, damit Einheiten und Skalierung zu deiner Zeichensoftware passen. Wähle unter **Display units** Zoll oder Millimeter für gut lesbare Angaben in der Spalte **Size**. Stelle **SVG scale** passend zur Exportskalierung deines SVG-Editors ein. Passe **DXF import units** an deine Eingangsdatei an und stelle **DXF export units** auf die Einheit ein, die deine Schneidesoftware erwartet. Prüfe in derselben Ansicht auch **Space between parts** und **Part rotations** vor dem Start.

![Ansicht Settings in deepnest-next mit Display units, Space between parts, Part rotations, SVG scale, DXF import units und DXF export units](/img/screenshots/settings.png)

## Maße nach dem Import prüfen

Klicke auf **Import**, um deine vorbereitete Datei in die Teileliste zu laden. Kontrolliere direkt nach dem Laden die Spalte **Size** für jedes Teil und für das äußere Rechteck der Platte. Prüfe, ob Breite und Höhe mit deiner Originalzeichnung übereinstimmen, bevor du auf **Start nest** klickst.

## Fehlerbehebung

### Teile erscheinen in der falschen Größe

Prüfe direkt nach dem Import die Spalte **Size**. Passe bei SVG-Dateien den Wert **SVG scale** in **Settings** an und importiere die Datei erneut. Kontrolliere bei DXF-Dateien die Einstellungen **DXF import units** und **Display units** in **Settings** und wiederhole den Import, bis die angezeigten Maße zu deiner Zeichnung passen.

### Exportierte DXF-Datei hat falsche Maße

Öffne **Settings** und kontrolliere **DXF export units**, bevor du auf **Export** klickst. Wähle das Einheitensystem, das deine CAD- oder Schneidesoftware erwartet, und exportiere das Layout erneut.

### Teile bleiben unplatziert

Stelle sicher, dass das größte äußere Rechteck über das Kontrollkästchen **Sheet** markiert wurde und groß genug für die Teile in der Spalte **Size** ist. Verringere **Space between parts** oder passe **Part rotations** in **Settings** an, wenn enge Formen mehr Spielraum brauchen, klicke erneut auf **Start nest** und prüfe die Anzahl der platzierten Teile.

### Zusätzliche Linien oder fehlende Konturen nach dem Import

Öffne die Ausgangsdatei in deinem CAD- oder Vektorprogramm. Schließe offene Konturen, entferne Texte, Hilfslinien und doppelt liegende Formen, speichere die bereinigte SVG- oder DXF-Datei und lade sie erneut über **Import**.
