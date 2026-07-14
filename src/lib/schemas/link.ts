import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .min(3, "Mínimo de 3 caracteres")
  .max(30, "Máximo de 30 caracteres")
  .regex(/^[a-zA-Z0-9-_]+$/, "Use apenas letras, números, - e _");

export const createLinkSchema = z.object({
  destinationUrl: z
    .string()
    .trim()
    .url("URL inválida")
    .refine(
      (value) => value.startsWith("http://") || value.startsWith("https://"),
      "A URL precisa começar com http:// ou https://",
    ),
  slug: slugSchema.optional(),
  expiresAt: z.iso.datetime({ offset: true }).optional().or(z.literal("")),
  utmSource: z.string().trim().max(100).optional().or(z.literal("")),
  utmMedium: z.string().trim().max(100).optional().or(z.literal("")),
  utmCampaign: z.string().trim().max(100).optional().or(z.literal("")),
  password: z.string().trim().min(4).max(72).optional().or(z.literal("")),
});

export type CreateLinkInput = z.infer<typeof createLinkSchema>;
