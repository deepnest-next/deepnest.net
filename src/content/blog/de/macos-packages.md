---
title: Signierte macOS-Pakete für v1.5.6
description: So wählst du das passende signierte und notarisierte macOS-Paket von v1.5.6 für Apple-Silicon- oder Intel-Macs.
date: 2025-07-02
category: Downloads
---

Für deepnest-next v1.5.6 stehen signierte und notarisierte macOS-Pakete bereit. Am 2. Juli 2025 wurden die Builds für **mac-arm64** und **mac-x64** aktualisiert, nachdem ein Fehler im Build-System behoben wurde. Beim ersten Upload vom 1. Juli fehlten dadurch benötigte Binärdateien von Abhängigkeiten.

## Zwischen mac-arm64 und mac-x64 wählen

Wähle das Paket passend zum Prozessor deines Macs.

- **mac-arm64** passt für Macs mit Apple-Silicon-Prozessor.
- **mac-x64** passt für Macs mit Intel-Prozessor.

Welcher Prozessor verbaut ist, siehst du unter macOS im Apfelmenü unter **Über diesen Mac**. Wähle auf der [v1.5.6-Release-Seite auf GitHub](https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6) eines der Pakete mit **mac-arm64** oder **mac-x64** vom 2. Juli 2025. Die älteren **darwin**-ZIP-Dateien vom 19. Mai sowie die **.blockmap**-Dateien stammen aus früheren Uploads und Update-Metadaten.

## DMG, PKG oder ZIP auswählen

Beide Architekturen stehen in drei Paketformaten bereit, damit du deepnest-next auf die gewohnte Art installieren kannst.

- **DMG** (`deepnest-v1.5.6-mac-arm64.dmg` oder `deepnest-v1.5.6-mac-x64.dmg`) öffnet ein Laufwerksabbild, aus dem du die App direkt in den Programme-Ordner ziehst.
- **PKG** (`deepnest-v1.5.6-mac-arm64.pkg` oder `deepnest-v1.5.6-mac-x64.pkg`) startet den macOS-Installationsassistenten.
- **ZIP** (`deepnest-v1.5.6-mac-arm64.zip` oder `deepnest-v1.5.6-mac-x64.zip`) entpackt das App-Paket direkt für eine manuelle Ablage.

## Aktualisierte Version laden

Wenn du am 1. Juli bereits ein macOS-Paket heruntergeladen hast, ersetze es durch die korrigierte Fassung vom 2. Juli, damit alle Abhängigkeiten vollständig enthalten sind. Alle aktuellen Downloads findest du im [Download-Bereich](/de/#goto-download) sowie direkt auf der [GitHub-Release-Seite von deepnest-next v1.5.6](https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6).
