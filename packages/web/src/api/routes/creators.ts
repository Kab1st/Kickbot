import { z } from "zod";
import { base } from "../__core/app";
import { lookupProfile } from "../kick/public-profile";

export const creators = {
  lookup: base
    .input(
      z.object({
        slug: z
          .string()
          .trim()
          .min(1)
          .max(25)
          .regex(/^[a-z0-9_-]+$/i),
      }),
    )
    .handler(({ input }) => lookupProfile(input.slug.toLowerCase())),
};
