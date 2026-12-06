# SNAIL-AI

SNAIL-AI's lab website, with an interactive Three.js ocean and a gallery of 3D lab portraits.

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open the [local preview](http://127.0.0.1:8000). Edit page content and styles in `src/site`, then run the build to update `dist`. The [project skill](.agents/skills/snail-aquarium/SKILL.md) describes the design and code.

## Hosting

With GitHub Actions selected as the Pages source, the [deployment workflow](.github/workflows/pages.yml) builds `main` and publishes `dist`.
