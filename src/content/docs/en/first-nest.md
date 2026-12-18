---
title: Your first nesting job
description: Import parts, mark a sheet, run the nesting search, and export a layout in deepnest-next.
order: 1
---

This guide walks you through a complete nesting job in deepnest-next from file import to export. You will load your shapes, mark a sheet, set part quantities, and save a finished layout.

## Import your parts and sheet

Click **Import** to load your SVG or DXF files into the parts list. Review the **Size** column right away to confirm that each shape matches the dimensions of your design. If a size looks unexpected, check your unit and scale options in **Settings** before starting the nest.

## Mark the sheet and set quantities

Locate the largest outer rectangle in the list and check its **Sheet** box to define the cutting area. Set the **Quantity** for each part you want to place on the sheet. Confirm that every part fits inside the sheet dimensions shown in the **Size** column.

![Parts list in deepnest-next showing alphabet outlines and a 500x500 mm rectangle marked with the Sheet checkbox](/img/screenshots/parts2.png)

## Check basic nesting settings

Open **Settings** before running the job if you want to tune units or spacing. Set **Display units** to inches or millimeters to match your project. Set **Space between parts** to leave clearance around each shape, and adjust **Part rotations** to control allowed orientations during nesting.

## Start the nest and review results

Click **Start nest** to begin arranging your parts on the sheet. The app keeps searching for tighter solutions and updates the layout whenever it finds a better arrangement. Check the result summary to see how many sheets are used and how many parts are placed.

## Stop and export the layout

Click **Stop nest** once the layout looks ready and the sheets used and parts placed match your goal. Click **Export** to save the finished nesting result for your cutting workflow.
