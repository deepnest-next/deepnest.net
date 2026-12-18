---
title: Signed macOS packages for v1.5.6
description: Choose the right signed and notarized v1.5.6 macOS package for Apple Silicon or Intel Macs.
date: 2025-07-02
category: Downloads
---

Signed and notarized macOS packages are available for deepnest-next v1.5.6. On July 2, 2025, both the **mac-arm64** and **mac-x64** builds were updated after fixing a build-system issue that left out dependency binaries in the initial July 1 upload.

## Choose mac-arm64 or mac-x64

Pick the package that matches your Mac processor.

- **mac-arm64** targets Macs with Apple Silicon processors.
- **mac-x64** targets Macs with Intel processors.

To check your processor in macOS, open the Apple menu and select **About This Mac**. On the [v1.5.6 release page on GitHub](https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6), choose one of the **mac-arm64** or **mac-x64** packages uploaded on July 2, 2025. The older **darwin** ZIP files from May 19 and the **.blockmap** files are separate artifacts from earlier uploads and update tooling.

## Pick DMG, PKG, or ZIP

Each architecture comes in three package formats so you can install deepnest-next the way you prefer.

- **DMG** (`deepnest-v1.5.6-mac-arm64.dmg` or `deepnest-v1.5.6-mac-x64.dmg`) mounts a disk image so you can drag the app into your Applications folder.
- **PKG** (`deepnest-v1.5.6-mac-arm64.pkg` or `deepnest-v1.5.6-mac-x64.pkg`) runs the standard macOS installer wizard.
- **ZIP** (`deepnest-v1.5.6-mac-arm64.zip` or `deepnest-v1.5.6-mac-x64.zip`) unpacks the app bundle directly for manual placement.

## Download the updated build

If you downloaded a macOS package on July 1, replace it with the updated July 2 build so all dependency binaries are included. You can get the latest installers from the [download section](/en/#goto-download) or inspect every asset on the [deepnest-next v1.5.6 GitHub release](https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6).
