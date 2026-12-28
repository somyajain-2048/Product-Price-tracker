import { z } from "zod";

export const productSchemaValidation = z.object({
  url: z.string().trim().url(),
  title: z.string().trim().min(1).optional(),
  currentPrice: z.number().positive().optional(),
  image: z.string().nullable().optional(),
  site: z.string().trim().optional(),
  inStock: z.boolean().optional(),
});
