import { CATEGORIES, STYLES, type Materials, type StyleId } from "./catalogue";

/** Google Gemini image model used with the owner's own key (GOOGLE_API_KEY). Override with GEMINI_IMAGE_MODEL. */
const DEFAULT_GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";
const geminiImageModel = () =>
  process.env["GEMINI_IMAGE_MODEL"]?.trim() || DEFAULT_GEMINI_IMAGE_MODEL;

export type RenderInput = { image: string; styleId: StyleId; materials: Materials };
export type RenderResult =
  | { ok: true; data: string; mimeType: string }
  | { ok: false; reason: "unavailable" | "busy" | "failed" };

type GeminiResponse = {
  candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[];
};

/** Prompt is assembled only from catalogue names, never from visitor text. Returns null for unknown options. */
export function buildPrompt(styleId: StyleId, materials: Materials): string | null {
  const style = STYLES.find((s) => s.id === styleId);
  if (!style) return null;
  const finishes: string[] = [];
  for (const category of CATEGORIES) {
    const option = category.options.find((o) => o.id === materials[category.id]);
    if (!option) return null;
    finishes.push(`${category.label}: ${option.name}.`);
  }
  return [
    `Redesign the kitchen in this photo as a photorealistic interior design concept in a ${style.name} style.`,
    "Keep the same camera angle, room shape, walls, windows, doors, ceiling and floor area.",
    "Keep the sink, hob, chimney and large appliances in their existing positions.",
    "Replace only cabinets, countertop, backsplash, handles and fittings with these finishes:",
    ...finishes,
    "Tidy, uncluttered, natural daylight. No people, no text, no watermark.",
  ].join(" ");
}

export async function renderWithGemini(
  input: RenderInput,
  apiKey: string | undefined,
): Promise<RenderResult> {
  const prompt = buildPrompt(input.styleId, input.materials);
  if (!prompt) return { ok: false, reason: "failed" };
  if (!apiKey) return { ok: false, reason: "unavailable" };

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiImageModel()}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: "image/jpeg", data: input.image } },
              ],
            },
          ],
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      },
    );
  } catch (error) {
    console.error("Gemini request failed", error);
    return { ok: false, reason: "failed" };
  }

  if (!res.ok) {
    const body = await res.text();
    console.error("Gemini error", res.status, body.slice(0, 500));
    if (res.status === 429) {
      // "limit: 0" means the key has no image quota at all (billing not enabled): waiting won't help.
      return { ok: false, reason: /limit:\s*0\b/.test(body) ? "unavailable" : "busy" };
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return { ok: false, reason: "unavailable" };
    }
    return { ok: false, reason: "failed" };
  }

  const json = (await res.json()) as GeminiResponse;
  for (const part of json.candidates?.[0]?.content?.parts ?? []) {
    const data = part.inlineData?.data;
    if (data) return { ok: true, data, mimeType: part.inlineData?.mimeType ?? "image/png" };
  }
  console.error("Gemini returned no image");
  return { ok: false, reason: "failed" };
}
