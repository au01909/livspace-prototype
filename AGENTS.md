<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All rates, packages, materials, milestones and sample terms live in `src/lib/catalogue.ts`; screens never hard-code a price. Why: pricing must be swappable for real catalogue data.
- Price maths lives only in `src/lib/pricing.ts` (`estimate`), covered by `src/test/pricing.test.ts`. A `null` rate means unpriced and makes totals show as pending. Why: one source of truth for every screen.
- Journey state (photos, selections, review status) lives in `ProjectProvider` (`src/lib/project-store.tsx`), mounted in `__root.tsx`. Why: steps must keep selections when the user goes back.
- Each step is its own route (`/`, `/studio`, `/pricing`, `/confirm`, `/proposal`, `/timeline`); step order is `STEPS` in `src/components/site-header.tsx`.
- Live kitchen redesigns call Google Gemini directly with the owner's `GOOGLE_API_KEY` (not the Lovable AI Gateway) in `src/lib/visualise.server.ts`, via the `renderKitchen` server function. The prompt is built only from catalogue choices and a redesign starts only from a visitor click, through `generate()` in `ProjectProvider` (never from an effect). Style, material and package clicks also call `redesignSoon()`, which waits briefly so quick clicks share one request, and a redesign that finishes after the choices changed is redone once with the newest choices, so the "after" picture and the proposal preview match the final selection. `GEMINI_IMAGE_MODEL` overrides the default model. Why: the owner chose their own key, and the endpoint is public so it must not accept free text or run unprompted.
- `LIVE_REDESIGN` in `src/lib/features.ts` switches live AI redesigns on or off. It is currently `false`: the owner's Gemini key has no image quota, and the NVIDIA key cannot edit uploaded photos (Qwen-Image-Edit is not hosted; hosted FLUX Kontext accepts only NVIDIA's example images). When off, uploads are hidden and nothing calls an image model. The studio preview shows `materialImage(previewMaterials)`, one of 81 pre-rendered pictures in `public/kitchen-materials/` (the Warm wood sample with exactly those cabinet, countertop, backsplash and handle finishes, same layout), and changes only when the visitor presses Update preview. Review screens use `finalImage`, which always matches the final materials. Rebuild the pictures with `scripts/compose_materials.py` if swatches or options change. Why: the owner chose a sample-only prototype whose preview changes only the materials.
- Anything simulated (sample concepts, prices, review) is marked with `DemoNote`. Why: mock content must never read as a real Livspace quote or approval.
- Images are Lovable CDN assets imported as `*.asset.json` pointers.
