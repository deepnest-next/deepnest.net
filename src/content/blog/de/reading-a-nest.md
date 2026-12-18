---
title: Ein Nesting-Ergebnis richtig lesen
description: So deutest du die Ergebnisansicht in deepnest-next, vergleichst Lösungsvorschläge und prüfst die Platte vor dem Export.
date: 2026-12-18
category: Werkstatt
---

Sobald deepnest-next deine Teile anordnet, zeigt die Ergebnisansicht links die wichtigsten Kennzahlen und rechts die vollständige Vorschau der aktuellen Platte. Wenn du beide Bereiche zusammen prüfst, erkennst du schnell, wann ein Layout bereit für den Export ist.

![Ergebnisansicht in deepnest-next mit 1 sheet used, 180/180 parts placed, 0 seconds laser time saved, drei Balken unter best nests so far sowie 180 gepackten Herz-, Zahnrad- und Sichelteilen auf einer rechteckigen Platte](/img/screenshots/nesting_results.png)

## Kennzahlen in der Seitenleiste prüfen

Die linke Spalte fasst das aktive Layout übersichtlich zusammen. In diesem Beispiel meldet die Anzeige **1 sheet used** und **180/180 parts placed**, sodass alle angeforderten Teile auf einer einzigen Platte liegen.

Direkt darunter steht bei **laser time saved** der Wert **0 seconds**. Dieser Wert zählt eingesparte Verfahrzeit, wenn **Merge common lines** gemeinsame gerade Schnittkanten benachbarter Teile zusammenführt. Gebogene Konturen wie Herzen, Zahnräder und Sicheln teilen keine geraden Kanten, weshalb **0 seconds** hier genau dem erwarteten Ergebnis entspricht.

## Vorschläge unter best nests so far vergleichen

Unter **best nests so far** steht jeder waagerechte Balken für eine der besten gefundenen Anordnungen. Der schwarze Rahmen um den obersten Balken zeigt an, welches Layout gerade angezeigt wird.

Die farbigen Abschnitte in den Balken entsprechen den Teilegruppen, die auf der Platte in denselben Schraffurfarben dargestellt sind. Über die Balken kannst du die verschiedenen Kandidaten nacheinander in der Vorschau betrachten und die passende Variante für den Export auswählen.

## Plattenrand und Restfläche kontrollieren

Prüfe auf der Zeichenfläche entlang des dünnen Rechteckrahmens, ob alle Konturen vollständig innerhalb der Platte liegen und Innenkonturen wie die Bohrungen der Zahnräder sauber erhalten sind. In diesem Durchlauf rücken alle 180 Teile dicht an den linken Rand, und auf der rechten Seite bleibt ein zusammenhängendes rechteckiges Reststück frei.

Eine solche geschlossene Restfläche lässt sich einfach abtrennen und für einen späteren Auftrag weiterverwenden. Sobald die Stückzahl stimmt und die Vorschau sauber aussieht, klicke auf **Stop nest** und danach auf **Export**, um das Layout zu speichern.
