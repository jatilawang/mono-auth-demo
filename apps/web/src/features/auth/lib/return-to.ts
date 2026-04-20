import { z } from "zod";

export const DEFAULT_RETURN_TO = "/dashboard";

export function normalizeReturnTo(input: string | null | undefined): string {
  if (!input) {
    return DEFAULT_RETURN_TO;
  }

  const value = input.trim();

  if (!value.startsWith("/") || value.startsWith("//")) {
    return DEFAULT_RETURN_TO;
  }

  return value;
}

export const authFlowSchema = z.object({
  returnTo: z
    .string()
    .trim()
    .min(1, "Return path wajib diisi.")
    .refine(
      (value) => value.startsWith("/") && !value.startsWith("//"),
      "Gunakan path lokal seperti /dashboard atau /checkout.",
    ),
});

export type AuthFlowValues = z.infer<typeof authFlowSchema>;
