# LIVSPACE prototype

A clickable prototype of a kitchen renovation journey: see a kitchen redesigned in the
materials you choose, understand what it costs, book a site measurement, review the
proposal and follow the project timeline.

> All prices, packages, reviews and schedules are **illustrative demo data**, marked
> "Demo" in the app. Nothing is sent to Livspace and no real quote or approval is made.

## Scope

This prototype currently covers **the kitchen only**. The same journey (visualise the
space in chosen materials, see the price update, book a measurement, review the proposal,
follow the timeline) can be extended to the **entire property**: wardrobes, living room,
bedrooms, bathrooms and more, by adding rooms and their materials to the catalogue.

## How the prototype works

The journey has six steps, shown in the step bar at the top. Selections are kept as you
move back and forth between steps.

| Step | Screen                        | What you can do                                                                                                                                                                                                                                                                                                                             |
| ---- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | **Photo** (`/`)               | Start with the sample kitchen. Optionally add preferences: kitchen layout, budget, style and storage needs.                                                                                                                                                                                                                                 |
| 2    | **Design studio** (`/studio`) | Pick a style (Modern, Minimal, Warm wood, Contemporary) and materials for cabinets, countertop, backsplash and handles. Each swatch shows its price impact. Press **Update preview** to see the kitchen in exactly those materials, and drag the before/after slider to compare. **Compare styles** shows two or three styles side by side. |
| 3    | **Pricing** (`/pricing`)      | Compare three packages (Essential, Balanced, Premium) with price ranges, highlights and exclusions. The package matching your budget is marked Recommended. **View cost breakdown** itemises cabinets, countertop, backsplash, hardware, installation and other work.                                                                       |
| 4    | **Confirm** (`/confirm`)      | Review your choices, then either **enter dimensions** (wall lengths, ceiling height) or **arrange a site measurement** with your name, mobile number, optional email, full address, preferred date and time. Submitting sets the status to _Awaiting Livspace review_.                                                                      |
| 5    | **Proposal** (`/proposal`)    | Shows the proposal as pending until it is reviewed. **Simulate completed review** reveals the reviewed proposal: total, final design, itemised scope, services and exclusions, duration, warranty and payment milestones. Then **Approve**, **Request a change** or **Speak to an expert**.                                                 |
| 6    | **Timeline** (`/timeline`)    | Nine milestones from design approval to handover, each with a status (Completed, In progress, Upcoming) and an estimated date once approved. Expand a milestone for details.                                                                                                                                                                |

### Live pricing

Every material or style change recalculates the estimate straight away. The studio's
bottom bar shows the new range and what changed, for example
`▲ +₹10,000 · Natural oak veneer`. Rates live in `src/lib/catalogue.ts` and all price
maths in `src/lib/pricing.ts`, so real catalogue rates can replace the demo values in one
place. A rate set to `null` shows the estimate as _pending review_.

### Kitchen previews

The design studio shows the sample kitchen in the exact combination of materials you
choose. `public/kitchen-materials/` holds 81 pre-rendered images, one for every
cabinet × countertop × backsplash × handle combination, all with the same room layout.
They are built from the sample photo and the material swatches by
`scripts/compose_materials.py`.

An optional live mode redesigns a visitor's own photo with an image model (Google Gemini,
`src/lib/visualise.server.ts`). It is switched off by `LIVE_REDESIGN` in
`src/lib/features.ts`; when off, photo upload is hidden and no image model is called.

## Run locally

Requires Node.js 20 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

## Test

```sh
npm test           # unit tests: pricing, previews, redesign logic, booking validation
npx tsc --noEmit   # type check
```

## Build and deploy

```sh
npm run build      # static site in dist/client (index.html + _redirects)
```

Deploy `dist/client` to any static host. On Netlify, drag the folder onto
https://app.netlify.com/drop. `public/_redirects` makes every page URL load the app.

## Project structure

```
src/routes/        one file per step (index, studio, pricing, confirm, proposal, timeline)
src/lib/           catalogue (demo data), pricing, journey state, booking validation
src/components/    step header, before/after slider, design summary, UI kit
src/assets/        sample kitchen photos and material swatches
public/kitchen-materials/   81 pre-rendered material previews
scripts/           preview image generator
```

Built with React, TanStack Start/Router, Tailwind CSS and Vite.
