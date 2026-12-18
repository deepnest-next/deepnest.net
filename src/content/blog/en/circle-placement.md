---
title: Fix for SVG circle placement in v1.5.6
description: Release v1.5.6 keeps SVG circle parts inside the sheet, plus one quick way to inspect your exported layout.
date: 2025-05-19
category: Release
---

deepnest-next v1.5.6 fixes a placement bug where SVG circle parts could end up outside the sheet area. The fix resolves issue #125 through [pull request #126](https://github.com/deepnest-next/deepnest/pull/126) and ships in the [v1.5.6 release on GitHub](https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6).

## What changed in v1.5.6

In earlier builds, circular parts defined as SVG circles could be positioned beyond the marked sheet rectangle during nesting. Version 1.5.6 corrects how those circle parts are placed so they stay inside the sheet boundaries. You can inspect the exact changes in the [v1.5.5 to v1.5.6 changelog](https://github.com/deepnest-next/deepnest/compare/v1.5.5...v1.5.6).

## One quick way to check a layout

Before sending a file with circles to a laser cutter or CNC machine, enable **Export with Sheet Boundborders?** in **Settings** and export your finished nest. Open the exported SVG or DXF in your CAD or vector editor and look for the outer sheet frame.

With the sheet border included in the exported file, any stray circle or shifted outline stands out immediately against the material boundary. Confirm that every circular part sits inside that frame and that the placed parts count in deepnest-next matches your required total.
