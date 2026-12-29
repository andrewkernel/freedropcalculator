# Windows handoff for freedropcalculator

Open this repository in Codex on the PC that has Fortnite installed. Paste this prompt.

> Read HANDOFF.md. Help me export the current Barrier Bay island on this PC and integrate the surface heights into the calculator. Check the installed versions and available files first. Keep raw game assets local. Test the geometry and routes locally and show me the results before publishing.

## Starting point

- [Production](https://freedropcalculator.vercel.app/) uses the static site on main. GitHub Pages uses the separate pages-redirect branch. Leave that branch alone.
- The existing calculator uses a 512 × 512 landscape grid pinned to 44.00. No tree or roof layer has been imported. The imagery can change independently. Confirm the island and build before combining data.
- Serve the repo locally with `py -m http.server 4173 --bind 127.0.0.1`. Open [a test route](http://127.0.0.1:4173/?route=0.1,0.53,0.9,0.55,0.51,0.38). Save baseline timings.

## Export on Windows

1. Check that you've played the current island on this installation. Close the game. Check compatibility of [FortniteHeightmap](https://github.com/Mqlvin/FortniteHeightmap/releases), [FortnitePorting](https://github.com/h4lfheart/FortnitePorting/releases) and [Blender](https://www.blender.org/download/). The generator's bundled 40.40 sample belongs to an older map. Current build support is unverified.
2. Follow the [generator walkthrough](https://github.com/Mqlvin/FortniteHeightmap/blob/master/USAGE.md) for the Blender plugin, mesh and export settings. Start the export server before exporting. Select the island, Select All, then Include Main Level. Enable Landscape, Actors and Instanced Actors only. Export to Blender. Keep the server console open for the folder paths.
3. In the generator, use the printed chunks and assets paths. Start at 4096 resolution and enable the extra terrain-only output. Record the game build and generator version.
4. Keep the matching files from the same output folder together outside the public repository. Preserve the original 16-bit PNGs. To resume on another machine, transfer just these files privately along with the build number.

| File | Purpose |
| --- | --- |
| heightmap.png | Top surface of the exported meshes |
| terrainmap.png | Bare terrain reference |
| mapdata.json | Coordinate bounds and height scale |

## Integration and checks

- Inspect the installed generator's encoding, axis orientation, bounds, missing values and scale. Decode 16-bit samples offline. A browser canvas can discard precision. Register both rasters to the displayed map using several widely separated landmarks. Verify alignment at zoom and check water, open ground, rooftops and tree crowns. Avoid stretching the full export to the square map.
- In terrain.js keep ground and surface queries separate. Derive obstacle heights from the aligned surface minus terrain in metres. This captures the topmost geometry without identifying object types, gaps under bridges or walkable surfaces. Check for missing foliage and outliers.
- In flight.js use the surface for approach clearance and support elevated landing targets. Sample densely enough to catch narrow obstacles. Keep deployment and reopen triggers separate from collision checks until gameplay measurements justify changes. Test both cut and normal routes. Preserve the existing terrain fallback.
- Keep app.js and index.html map-first with no sign-in. Compare the same bus lines before and after on open ground, a roof, a wooded approach and a ridge. Check desktop and mobile, pin dragging, reset, load failures and route latency. Report model estimates separately from actual replay validation.
- Before release check redistribution permission for any derived data. Keep source meshes, installation files, credentials and raw exports out of Git and deployment uploads. Production was previously deployed separately via Vercel. A push to main alone does not verify a production release.
