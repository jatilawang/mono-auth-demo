import { z } from "zod";

export const merchantCategorySourceSchema = z.enum([
  "seed",
  "approved_suggestion",
]);

export type MerchantCategorySource = z.infer<typeof merchantCategorySourceSchema>;

export const merchantCategorySchema = z.object({
  description: z.string(),
  examples: z.array(z.string()),
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  source: merchantCategorySourceSchema,
});

export type MerchantCategory = z.infer<typeof merchantCategorySchema>;

export const merchantCategoryReviewPolicySchema = z.object({
  reviewSlaBusinessDays: z.number().int().positive(),
  reviewSlaLabel: z.string(),
  selectionMode: z.literal("fixed_catalog_only"),
  teamOwner: z.literal("Merchant Operations"),
});

export type MerchantCategoryReviewPolicy = z.infer<
  typeof merchantCategoryReviewPolicySchema
>;

export const merchantCategoryReviewPolicy = merchantCategoryReviewPolicySchema.parse({
  reviewSlaBusinessDays: 2,
  reviewSlaLabel: "1x2 hari",
  selectionMode: "fixed_catalog_only",
  teamOwner: "Merchant Operations",
});

export const merchantApplicationSchema = z.object({
  businessDescription: z.string().trim().min(10).max(500),
  businessName: z.string().trim().min(3).max(100),
  categoryId: z.string().trim().min(1),
  districtName: z.string().trim().min(3).max(80),
  emailAddress: z.string().trim().email(),
  phoneNumber: z.string().trim().min(8).max(20),
  villageName: z.string().trim().min(3).max(80),
});

export const merchantCategorySuggestionSchema = z.object({
  businessUseCase: z.string().trim().min(10).max(500),
  nearestCategoryId: z.string().trim().min(1).optional(),
  requesterEmail: z.string().trim().email(),
  requesterName: z.string().trim().min(3).max(100),
  suggestedCategoryName: z.string().trim().min(3).max(100),
});

export const merchantCategorySuggestionReviewSchema = z
  .object({
    decision: z.enum(["approved", "rejected"]),
    recommendedCategoryId: z.string().trim().min(1).optional(),
    reviewReason: z.string().trim().min(10).max(500),
  })
  .superRefine((payload, ctx) => {
    if (payload.decision === "rejected" && !payload.recommendedCategoryId) {
      ctx.addIssue({
        code: "custom",
        message: "Kategori terdekat wajib diisi saat usulan ditolak.",
        path: ["recommendedCategoryId"],
      });
    }
  });

export type MerchantApplicationInput = z.infer<typeof merchantApplicationSchema>;
export type MerchantCategorySuggestionInput = z.infer<
  typeof merchantCategorySuggestionSchema
>;
export type MerchantCategorySuggestionReviewInput = z.infer<
  typeof merchantCategorySuggestionReviewSchema
>;

export const storedMerchantApplicationSchema = merchantApplicationSchema.extend({
  categoryName: z.string(),
  id: z.string(),
  ownerBoundary: z.literal("Merchant Operations"),
  policyMode: z.literal(merchantCategoryReviewPolicy.selectionMode),
  reviewSlaLabel: z.literal(merchantCategoryReviewPolicy.reviewSlaLabel),
  status: z.literal("pending_review"),
  submittedAt: z.string().datetime(),
  submittedAtUnix: z.number().int().nonnegative(),
});

export type StoredMerchantApplication = z.infer<
  typeof storedMerchantApplicationSchema
>;

export const storedMerchantCategorySchema = merchantCategorySchema.extend({
  createdAt: z.string().datetime(),
  createdBySuggestionId: z.string().nullable(),
  ownerBoundary: z.literal("Merchant Operations"),
});

export type StoredMerchantCategory = z.infer<typeof storedMerchantCategorySchema>;

export const storedMerchantCategorySuggestionSchema =
  merchantCategorySuggestionSchema.extend({
    createdCategoryId: z.string().optional(),
    id: z.string(),
    ownerBoundary: z.literal("Merchant Operations"),
    recommendedCategoryId: z.string().optional(),
    reviewDueAt: z.string().datetime(),
    reviewReason: z.string().optional(),
    reviewedAt: z.string().datetime().optional(),
    reviewedBy: z.string().optional(),
    status: z.enum(["approved", "pending_review", "rejected"]),
    submittedAt: z.string().datetime(),
    submittedAtUnix: z.number().int().nonnegative(),
  });

export type StoredMerchantCategorySuggestion = z.infer<
  typeof storedMerchantCategorySuggestionSchema
>;

export const merchantCategorySuggestionReviewResultSchema = z.object({
  suggestedCategory: storedMerchantCategorySchema.nullable(),
  suggestion: storedMerchantCategorySuggestionSchema,
});

export type MerchantCategorySuggestionReviewResult = z.infer<
  typeof merchantCategorySuggestionReviewResultSchema
>;

export const merchantOpsAccessScopeSchema = z.enum([
  "internal-review",
  "public-onboarding",
]);

export type MerchantOpsAccessScope = z.infer<
  typeof merchantOpsAccessScopeSchema
>;

export const merchantOpsErrorCodeSchema = z.enum([
  "forbidden",
  "invalid_payload",
  "internal_error",
  "not_found",
  "payload_too_large",
  "unauthorized",
  "unknown_category",
  "category_already_exists",
  "duplicate_category_suggestion",
  "too_many_requests",
  "unknown_nearest_category",
  "unknown_category_suggestion",
  "unsupported_media_type",
  "suggestion_already_reviewed",
  "invalid_recommended_category",
]);

export type MerchantOpsErrorCode = z.infer<typeof merchantOpsErrorCodeSchema>;

export const merchantOpsErrorResponseSchema = z.object({
  error: merchantOpsErrorCodeSchema,
  message: z.string(),
});

export type MerchantOpsErrorResponse = z.infer<
  typeof merchantOpsErrorResponseSchema
>;

export const listMerchantCategoriesResponseSchema = z.object({
  categories: z.array(merchantCategorySchema),
  policy: merchantCategoryReviewPolicySchema,
});

export type ListMerchantCategoriesResponse = z.infer<
  typeof listMerchantCategoriesResponseSchema
>;

export const listMerchantApplicationsResponseSchema = z.object({
  applications: z.array(storedMerchantApplicationSchema),
});

export type ListMerchantApplicationsResponse = z.infer<
  typeof listMerchantApplicationsResponseSchema
>;

export const createMerchantApplicationResponseSchema = z.object({
  application: storedMerchantApplicationSchema,
});

export type CreateMerchantApplicationResponse = z.infer<
  typeof createMerchantApplicationResponseSchema
>;

export const listMerchantCategorySuggestionsResponseSchema = z.object({
  suggestions: z.array(storedMerchantCategorySuggestionSchema),
});

export type ListMerchantCategorySuggestionsResponse = z.infer<
  typeof listMerchantCategorySuggestionsResponseSchema
>;

export const createMerchantCategorySuggestionResponseSchema = z.object({
  suggestion: storedMerchantCategorySuggestionSchema,
});

export type CreateMerchantCategorySuggestionResponse = z.infer<
  typeof createMerchantCategorySuggestionResponseSchema
>;

export const merchantOpsHealthResponseSchema = z.object({
  service: z.literal("merchant-ops-svc"),
  status: z.literal("ok"),
});

export type MerchantOpsHealthResponse = z.infer<
  typeof merchantOpsHealthResponseSchema
>;

export const merchantOpsServicePaths = {
  healthz: "/healthz",
  merchantApplications: "/merchant-applications",
  merchantCategories: "/merchant-categories",
  merchantCategorySuggestions: "/merchant-category-suggestions",
  merchantCategorySuggestionReview: (suggestionId: string) =>
    `/merchant-category-suggestions/${suggestionId}/review`,
} as const;
