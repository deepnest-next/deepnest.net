---
title: Reading a nesting result
description: Learn how to read the deepnest-next result view, compare candidate layouts, and inspect your sheet before export.
date: 2026-12-18
category: Workshop
---

Once deepnest-next starts arranging parts, the result view gives you live numbers on the left and a full preview of the current sheet on the right. Reading both sides together tells you when a layout is ready to stop and export.

![Result view in deepnest-next showing 1 sheet used, 180/180 parts placed, 0 seconds laser time saved, three best nests so far bars, and 180 packed heart, gear, and crescent parts on one rectangular sheet](/img/screenshots/nesting_results.png)

## Read the placement numbers

The left panel summarizes the active layout at a glance. In this example, the counter reports **1 sheet used** and **180/180 parts placed**, confirming that every requested copy fits on a single sheet.

Right below the part count, **laser time saved** shows **0 seconds**. That counter tracks travel saved when **Merge common lines** combines shared straight edges between adjacent parts. Curved outlines like hearts, gears, and crescents have no shared straight segments to merge, so **0 seconds** is the expected reading here.

## Compare bars under best nests so far

Under **best nests so far**, each horizontal bar represents one of the strongest layouts found during the search. The black outline around the top bar marks the arrangement currently displayed on the canvas.

The colored segments inside each bar correspond to the part groups shown with matching hatch colors on the sheet. Selecting any bar loads that candidate layout onto the canvas so you can inspect it before exporting.

## Check the sheet edges and remnant space

On the canvas, scan the thin rectangular border to verify that every part sits cleanly inside the sheet and that inner cutouts like gear center holes appear intact. In this run, deepnest-next packs all 180 parts toward the left edge and leaves a single rectangular offcut open on the right.

A clean remnant block like this is easy to cut off and reuse for a later job. When the placement count matches your target and the sheet preview looks clear, click **Stop nest** and then **Export** to save the layout.
