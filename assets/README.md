# Assets Directory

Structured asset library for `Ludex`, organized by origin and media category.

## Directory Structure

```text
assets/
├── brand/                    First-party Ludex identity files
│   ├── logos/                Full horizontal website logos (light and dark variants)
│   ├── marks/                Standalone emblems, favicons, and square app icons
│   └── social/               OpenGraph previews and repository banners
├── logos/                    Downloaded third-party logos
│   ├── platforms/            Operating systems, browsers, and gaming platforms
│   ├── technologies/         Protocols, runtimes, and stack marks
│   └── partners/             External integrations and collaborator marks
├── pictures/                 Photographic and raster imagery
│   ├── hardware/             Controller hardware, phones, and desk setups
│   ├── ui/                   Interface captures and screen previews
│   └── editorial/            Environment and context photography
├── generated/                Generated visual resources and explorations
│   ├── brand/                Generated logo studies and identity renders
│   ├── visuals/              Generated hero scenes and product renders
│   └── textures/             Surface finishes and material maps
└── diagrams/                 Technical schematics and routing vectors
```

## Naming Conventions

- Use lowercase kebab-case filenames with explicit theme or variant suffixes (for example `ludex-logo-dark.svg` and `ludex-logo-light.svg`).
- Keep third-party downloads inside `assets/logos/` or `assets/pictures/` without altering vendor mark colors.
- Store raw model outputs under `assets/generated/` and place finalized production web vectors under `assets/brand/`.
