/**
 * Live AI redesigns of the visitor's own photo (Google Gemini, see visualise.server.ts).
 *
 * false: the prototype uses only the sample kitchen. Uploads are hidden, nothing is sent to an
 * image model, and the "after" picture is the sample concept closest to the chosen style and
 * materials. Set to true once GOOGLE_API_KEY has image quota (billing enabled in Google AI Studio).
 */
export const LIVE_REDESIGN = false;
