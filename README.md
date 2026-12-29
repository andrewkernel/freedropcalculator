# freedropcalculator

Plan a Fortnite drop on Barrier Bay. Set the Battle Bus route and a landing point to estimate when to jump, deploy your glider, and land.

[Open the calculator](https://freedropcalculator.vercel.app/) · [Try an example route](https://freedropcalculator.vercel.app/?route=0.1,0.53,0.9,0.55,0.51,0.38)

![Map with a Battle Bus route, landing marker, and estimated flight steps](preview.webp)

## How to use it

1. Place the bus start and bus end in the direction the bus is traveling.
2. Place your landing pin. Drag any pin to refine the route.
3. Read the estimated times from the bus start. When the calculator recommends cutting the glider, it also shows where to cut and when to expect it to reopen.

## Run locally

Requires Python 3 and a browser with internet access for map imagery and elevation data. There is no build step.

```sh
git clone https://github.com/andrewkernel/freedropcalculator.git
cd freedropcalculator
python3 -m http.server 4173 --bind 127.0.0.1
```

On Windows, use `py -m http.server 4173 --bind 127.0.0.1`. Open [the local example route](http://127.0.0.1:4173/?route=0.1,0.53,0.9,0.55,0.51,0.38).

## How it works

| File | Purpose |
| --- | --- |
| `app.js` | Map, draggable pins, and route display |
| `terrain.js` | Loads and samples the 512 × 512 elevation grid pinned to Fortnite build 44.00 |
| `flight.js` | Compares direct normal-glide and glider-cut routes |

The current source models steady forward glide at 18 m/s based on replay measurements. Landing times are estimates. The public model uses terrain elevation and omits buildings and trees. Map imagery can update independently of the elevation grid.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for local checks and what to include in a bug report. The [heightmap handoff](HANDOFF.md) documents private Windows experiments with surface data.

## Data and licenses

Project code and documentation are released under the [BSD 2-Clause License](LICENSE). The bundled [Leaflet](https://leafletjs.com/) files retain their [upstream license](LICENSE-LEAFLET).

Map imagery comes from [Fortnite-API](https://fortnite-api.com/) and elevation data comes from [Landed](https://github.com/tjpatel04/landed). Fortnite imagery and other Epic Games material belong to their respective rights holders. This is a fan project and is not endorsed by Epic Games.
