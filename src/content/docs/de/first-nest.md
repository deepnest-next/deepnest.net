---
title: Erster Nesting-Durchlauf
description: Importiere Teile, markiere eine Platte, starte die Berechnung und exportiere das fertige Layout in deepnest-next.
order: 1
---

Diese Anleitung führt dich Schritt für Schritt durch einen kompletten Nesting-Durchlauf in deepnest-next vom Import bis zum Export. Du lädst deine Formen, markierst eine Platte, legst die Stückzahlen fest und speicherst das fertige Layout.

## Teile und Platte importieren

Klicke auf **Import**, um deine SVG- oder DXF-Dateien in die Teileliste zu laden. Prüfe direkt in der Spalte **Size**, ob jede Form mit den Maßen deiner Zeichnung übereinstimmt. Wenn ein Maß abweicht, kontrolliere zuerst die Einheiten und Skalierung in **Settings**, bevor du die Berechnung startest.

## Platte markieren und Stückzahlen festlegen

Suche das größte äußere Rechteck in der Liste und aktiviere das Kontrollkästchen **Sheet**, um die Platte als Arbeitsfläche festzulegen. Trage bei jedem gewünschten Teil die benötigte Stückzahl unter **Quantity** ein. Prüfe anhand der Spalte **Size**, ob jedes Teil in die Abmessungen der Platte passt.

![Teileliste in deepnest-next mit Buchstabenkonturen und einem 500x500-mm-Rechteck mit aktiviertem Kontrollkästchen Sheet](/img/screenshots/parts2.png)

## Grundlegende Nesting-Einstellungen prüfen

Öffne vor dem Start **Settings**, wenn du Einheiten oder Abstände anpassen möchtest. Stelle **Display units** passend zu deinem Projekt auf Zoll oder Millimeter ein. Lege über **Space between parts** den gewünschten Abstand zwischen den Teilen fest und passe **Part rotations** an die zulässigen Drehungen deiner Teile an.

## Nesting starten und Ergebnisse prüfen

Klicke auf **Start nest**, um die Teile auf der Platte anzuordnen. Die Anwendung sucht fortlaufend nach besseren Lösungen und aktualisiert das Layout, sobald eine günstigere Anordnung gefunden wird. In der Ergebnisübersicht siehst du die Anzahl der verwendeten Platten und der platzierten Teile.

## Berechnung stoppen und Layout exportieren

Klicke auf **Stop nest**, sobald das Layout deinen Anforderungen entspricht und die Angaben zu verwendeten Platten und platzierten Teilen passen. Klicke anschließend auf **Export**, um das fertige Nesting-Ergebnis für deine Weiterverarbeitung zu speichern.
