# freedropcalculator

A terrain-aware Fortnite drop planner for Barrier Bay. [Open the map](https://freedropcalculator.vercel.app/).

Tap the bus start, bus end, and landing spot. Drag the pins to adjust the route. The map displays estimated jump, glide, cut, and landing times from the bus start.

Serve the repository with `python3 -m http.server 4173` and open `http://localhost:4173` to run it locally. The browser uses Leaflet and loads imagery from Fortnite-API and the Barrier Bay elevation grid from Landed. The elevation grid is pinned to build 44.00. Timing assumes a direct approach and omits buildings.

[Fortnite-API](https://fortnite-api.com/) · [Landed](https://github.com/tjpatel04/landed) · [Leaflet](https://leafletjs.com/)

Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.

![freedropcalculator showing a calculated route](preview.webp)

[Windows handoff for tree and building heights](HANDOFF.md)
