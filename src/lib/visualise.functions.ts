import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { renderWithGemini } from "./visualise.server";

const schema = z.object({
  // Base64 JPEG, already shrunk in the browser. The cap keeps a caller from sending huge files.
  image: z
    .string()
    .min(100)
    .max(4_000_000)
    .regex(/^[A-Za-z0-9+/=]+$/),
  styleId: z.enum(["modern", "minimal", "wood", "contemporary"]),
  materials: z.object({
    cabinet: z.string().max(40),
    counter: z.string().max(40),
    splash: z.string().max(40),
    handle: z.string().max(40),
  }),
});

/** Public by design (visitors have no accounts): it only accepts catalogue choices, never free text. */
export const renderKitchen = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => renderWithGemini(data, process.env["GOOGLE_API_KEY"]));
