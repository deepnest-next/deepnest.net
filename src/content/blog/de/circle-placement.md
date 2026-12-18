---
title: Korrektur für SVG-Kreise in v1.5.6
description: deepnest-next v1.5.6 platziert SVG-Kreisteile zuverlässig innerhalb der Platte, mit einem schnellen Prüfschritt vor dem Schnitt.
date: 2025-05-19
category: Version
---

deepnest-next v1.5.6 behebt einen Fehler, bei dem SVG-Kreisteile außerhalb der Platte platziert werden konnten. Die Korrektur löst Issue #125 über [Pull Request #126](https://github.com/deepnest-next/deepnest/pull/126) und ist auf der [v1.5.6-Release-Seite auf GitHub](https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6) verfügbar.

## Was sich in v1.5.6 ändert

In früheren Versionen konnten runde Teile aus SVG-Kreiselementen beim Nesting außerhalb des markierten Plattenrechtecks landen. Mit Version 1.5.6 bleiben diese Kreisteile zuverlässig innerhalb der Plattengrenzen. Alle Änderungen im Detail stehen im [Changelog von v1.5.5 auf v1.5.6](https://github.com/deepnest-next/deepnest/compare/v1.5.5...v1.5.6).

## Ein schneller Weg zur Layout-Prüfung

Aktiviere vor dem Zuschnitt in **Settings** die Option **Export with Sheet Boundborders?** und exportiere dein fertiges Layout. Öffne die exportierte SVG- oder DXF-Datei anschließend in deinem CAD- oder Vektorprogramm und prüfe den äußeren Plattenrahmen.

Durch die mitexportierte Begrenzung fällt jeder verrutschte Kreis sofort ins Auge. Prüfe, ob alle Kreisteile vollständig innerhalb dieses Rahmens liegen und die Zahl der platzierten Teile in deepnest-next mit deiner Stückzahl übereinstimmt.
