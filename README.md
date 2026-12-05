# Livspace Kitchen Visualiser (prototype)

A clickable prototype for the Livspace PM case: see a kitchen redesigned in your chosen
materials, understand the cost, book a site measurement, review the proposal and follow
the project timeline.

Flow: Photo → Design studio → Pricing → Confirm → Proposal → Timeline.
All prices, packages, reviews and schedules are illustrative demo data.

## Run locally

Requires Node.js 20+.

```sh
npm install
npm run dev        # http://localhost:5173
```

## Build and deploy

```sh
npm run build      # static site in dist/client (index.html + _redirects)
```

Deploy `dist/client` to any static host. On Netlify, drag the folder onto
https://app.netlify.com/drop; `_redirects` makes every page URL load the app.

## Tests

```sh
npm test           # unit tests (pricing, previews, booking validation)
npx tsc --noEmit   # type check
```

## Material previews

`public/kitchen-materials/` holds 81 pre-rendered images: the sample kitchen in every
cabinet × countertop × backsplash × handle combination, with the same layout.
Rebuild them with `scripts/compose_materials.py` if swatches or options change.
