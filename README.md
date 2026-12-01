# NetMap

Maps of cyberspace in the browser: every network on the internet, where it
lives, who it connects to and the routes between them, drawn with deck.gl
and MapLibre on a 2D map or a 3D globe.

**Try it at https://netmap.live/**

<a href="https://netmap.live/"><img src="screens/homepage-Dec-2026.webp" alt="NetMap's homepage: the globe lit by Europe's networks, a network search, and cards for cyberspace, the physical layer, Starlink and incidents"/></a>

The homepage's cards open its current scenes.

## By the numbers

- **About 81,000 networks** (autonomous systems) and **680,000 links**
  between them from CAIDA's AS relationships, rebuilt monthly.
- **Three layouts in one world**: *cyber*, pure topology in the Opte
  project's look; *geo*, each network at home; and *hybrid*, the core
  pinned in place with its families grown around it. A slider glides
  between them.
- **Every link a permalink**: the camera, the layout, the selected network
  and every control are in the URL.

## Highlights

- **Cyberspace**: the internet's topology laid out by a port of Opte's LGL,
  with traceroute-style sampling from one vantage point up to the full graph.
- **The physical layer**: networks at their points of presence, with links
  bundled into fibers between the cities they meet in.
- **Starlink**: its points of presence, customer regions, gateways,
  prefixes and live BGP, and the constellation overhead.
- **Incidents**: outages stepped through their timelines as they spread
  from network to network.
- **Orbits**: satellites, Iridium's crosslinks and the Deep Space Network's
  live links on the globe.

## Design

See [DESIGN.md](DESIGN.md) for the pipeline, layouts, apps, data sources
and deployment.

## Development

```sh
pip install -e pipeline
python -m netmap build --topology caida --name internet
cd web && npm install && npm run dev
# Visit http://localhost:5173/
```

Offline, `--topology synthetic` builds real networks with a synthetic graph.

## License

MIT, except `pipeline/netmap/native/lgl_opte.c`, which is GPL-2.0-or-later
(derived from [LGL](https://github.com/TheOpteProject/LGL)).
