---
title: Preparing SVG and DXF files
description: Prepare clean SVG and DXF files, configure units and scale, and troubleshoot common import issues in deepnest-next.
order: 2
---

Clean vector geometry and matching unit settings prevent scaling errors and unplaced parts during nesting. Use this guide to prepare your SVG and DXF files before import and solve common issues quickly.

## Prepare clean outlines

Draw every part as a closed outer outline in your CAD or vector editor. Remove text labels, dimension lines, title blocks, and stray geometry before saving your SVG or DXF file. Include a separate outer rectangle matching your material size if you plan to mark it as the **Sheet** after import. Delete duplicate overlapping outlines so each shape imports once.

## Configure units and scale in Settings

Open **Settings** before importing files so units and scale match your design software. Set **Display units** to inches or millimeters for clear readings in the **Size** column. Set **SVG scale** to match the export scale used by your SVG editor. Set **DXF import units** to match your incoming DXF file, and set **DXF export units** to match the units expected by your cutting software. Review **Space between parts** and **Part rotations** in the same view before starting a job.

![Settings view in deepnest-next showing Display units, Space between parts, Part rotations, SVG scale, DXF import units, and DXF export units](/img/screenshots/settings.png)

## Verify dimensions after import

Click **Import** to load your prepared file into the parts list. Check the **Size** column for each part and for the outer sheet rectangle immediately after loading. Confirm that every width and height matches your original drawing before clicking **Start nest**.

## Troubleshooting

### Parts import at the wrong size

Inspect the **Size** column right after import. For SVG files, update **SVG scale** in **Settings** and import the file again. For DXF files, check **DXF import units** and **Display units** in **Settings**, then import again until the listed dimensions match your design.

### Exported DXF dimensions look wrong

Open **Settings** and check **DXF export units** before clicking **Export**. Choose the unit system expected by your CAD or cutting software, then export the layout again.

### Parts stay unplaced

Verify that the largest outer rectangle is marked with the **Sheet** checkbox and is large enough for the parts listed in the **Size** column. Reduce **Space between parts** or adjust **Part rotations** in **Settings** when tight shapes need more flexibility, then click **Start nest** again and check the placed parts count.

### Extra lines or missing shapes appear after import

Open the original file in your CAD or vector editor. Close any open part outlines, remove notes, guides, and overlapping duplicate shapes, save the cleaned SVG or DXF file, and load it again with **Import**.
