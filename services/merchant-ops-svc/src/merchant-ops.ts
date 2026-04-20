import { createHash, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";

import {
  type MerchantOpsAccessScope,
  type MerchantApplicationInput,
  merchantCategoryReviewPolicy,
  type MerchantCategory,
  type MerchantCategorySuggestionInput,
  type MerchantCategorySuggestionReviewInput,
  type MerchantOpsErrorCode,
  type StoredMerchantApplication,
  type StoredMerchantCategory,
  type StoredMerchantCategorySuggestion,
} from "@repo/merchant-ops-contract";
import {
  baseMerchantCategories,
  findBaseMerchantCategoryById,
} from "@repo/merchant-ops";

import {
  getMerchantOpsPool,
  merchantOpsTableName,
} from "./db.ts";
import { runMerchantOpsMigrations } from "./migrations.ts";
import {
  enqueueMerchantApplicationSubmittedEvent,
  enqueueMerchantCategorySuggestionReviewedEvent,
  enqueueMerchantCategorySuggestionSubmittedEvent,
} from "./outbox.ts";

export class MerchantOpsServiceError extends Error {
  public readonly code: MerchantOpsErrorCode;
  public readonly statusCode: number;

  constructor(
    message: string,
    code: MerchantOpsErrorCode,
    statusCode: number,
  ) {
    super(message);
    this.code = code;
    this.name = "MerchantOpsServiceError";
    this.statusCode = statusCode;
  }
}

const buildEntityId = (prefix: string) =>
  `${prefix}-${randomUUID().slice(0, 8).toLowerCase()}`;

const buildAuditSubject = (value: string) =>
  createHash("sha256").update(value.trim().toLowerCase()).digest("hex");

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const normalizeCategoryName = (value: string) =>
  value.toLowerCase().replace(/\s+/g, " ").trim();

const ensureMerchantOpsReady = async () => {
  await runMerchantOpsMigrations();
};

type MerchantOpsWriteContext = {
  requestId: string;
  requestScope: MerchantOpsAccessScope;
};

type MerchantOpsReviewerContext = MerchantOpsWriteContext & {
  reviewerDisplay: string;
  reviewerSubject: string;
};

const insertAuditEvent = async (
  client: PoolClient,
  {
    actorDisplay,
    actorSubject,
    actorType,
    entityId,
    entityType,
    eventType,
    metadata,
    requestId,
    requestScope,
    result,
  }: {
    actorDisplay?: string;
    actorSubject: string;
    actorType: "internal-reviewer" | "public-requester";
    entityId: string;
    entityType: string;
    eventType: string;
    metadata: Record<string, unknown>;
    requestId: string;
    requestScope: MerchantOpsAccessScope;
    result: string;
  },
) => {
  await client.query(
    `
      INSERT INTO ${merchantOpsTableName("audit_events")} (
        id,
        event_type,
        actor_type,
        actor_subject,
        actor_display,
        request_id,
        request_scope,
        entity_type,
        entity_id,
        result,
        event_metadata,
        occurred_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, now()
      )
    `,
    [
      randomUUID(),
      eventType,
      actorType,
      actorSubject,
      actorDisplay ?? null,
      requestId,
      requestScope,
      entityType,
      entityId,
      result,
      JSON.stringify(metadata),
    ],
  );
};

const withMerchantOpsTransaction = async <T>(
  runner: (client: PoolClient) => Promise<T>,
) => {
  await ensureMerchantOpsReady();
  const client = await getMerchantOpsPool().connect();

  try {
    await client.query("BEGIN");
    const result = await runner(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const mapStoredMerchantCategory = (row: {
  created_at: Date | string;
  created_by_suggestion_id: string | null;
  description: string;
  examples: unknown;
  id: string;
  name: string;
  owner_boundary: string;
  slug: string;
  source: "approved_suggestion" | "seed";
}): StoredMerchantCategory => ({
  createdAt: new Date(row.created_at).toISOString(),
  createdBySuggestionId: row.created_by_suggestion_id,
  description: row.description,
  examples: Array.isArray(row.examples)
    ? row.examples.filter((value): value is string => typeof value === "string")
    : [],
  id: row.id,
  name: row.name,
  ownerBoundary: row.owner_boundary as "Merchant Operations",
  slug: row.slug,
  source: row.source,
});

const mapStoredMerchantCategorySuggestion = (row: {
  business_use_case: string;
  created_category_id: string | null;
  id: string;
  nearest_category_id: string | null;
  owner_boundary: string;
  recommended_category_id: string | null;
  requester_email: string;
  requester_name: string;
  review_due_at: Date | string;
  review_reason: string | null;
  reviewed_at: Date | string | null;
  reviewed_by: string | null;
  status: "approved" | "pending_review" | "rejected";
  submitted_at: Date | string;
  submitted_at_unix: number | string;
  suggested_category_name: string;
}): StoredMerchantCategorySuggestion => ({
  businessUseCase: row.business_use_case,
  createdCategoryId: row.created_category_id ?? undefined,
  id: row.id,
  nearestCategoryId: row.nearest_category_id ?? undefined,
  ownerBoundary: row.owner_boundary as "Merchant Operations",
  recommendedCategoryId: row.recommended_category_id ?? undefined,
  requesterEmail: row.requester_email,
  requesterName: row.requester_name,
  reviewDueAt: new Date(row.review_due_at).toISOString(),
  reviewReason: row.review_reason ?? undefined,
  reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : undefined,
  reviewedBy: row.reviewed_by ?? undefined,
  status: row.status,
  submittedAt: new Date(row.submitted_at).toISOString(),
  submittedAtUnix: Number(row.submitted_at_unix),
  suggestedCategoryName: row.suggested_category_name,
});

const listApprovedMerchantCategories = async () => {
  await ensureMerchantOpsReady();
  const { rows } = await getMerchantOpsPool().query<{
    created_at: Date | string;
    created_by_suggestion_id: string | null;
    description: string;
    examples: unknown;
    id: string;
    name: string;
    owner_boundary: string;
    slug: string;
    source: "approved_suggestion" | "seed";
  }>(`
    SELECT
      id,
      name,
      slug,
      description,
      examples,
      source,
      created_at,
      created_by_suggestion_id,
      owner_boundary
    FROM ${merchantOpsTableName("merchant_categories")}
    ORDER BY name ASC
  `);

  return rows.map(mapStoredMerchantCategory);
};

const listCategorySuggestionRecords = async (status?: string) => {
  await ensureMerchantOpsReady();
  const pool = getMerchantOpsPool();
  const baseQuery = `
    SELECT
      id,
      suggested_category_name,
      business_use_case,
      requester_name,
      requester_email,
      nearest_category_id,
      created_category_id,
      owner_boundary,
      recommended_category_id,
      review_due_at,
      review_reason,
      reviewed_at,
      reviewed_by,
      status,
      submitted_at,
      submitted_at_unix
    FROM ${merchantOpsTableName("merchant_category_suggestions")}
  `;
  const query =
    typeof status === "string" && status.length > 0
      ? `${baseQuery} WHERE status = $1 ORDER BY submitted_at_unix DESC`
      : `${baseQuery} ORDER BY submitted_at_unix DESC`;
  const values = typeof status === "string" && status.length > 0 ? [status] : [];
  const { rows } = await pool.query<{
    business_use_case: string;
    created_category_id: string | null;
    id: string;
    nearest_category_id: string | null;
    owner_boundary: string;
    recommended_category_id: string | null;
    requester_email: string;
    requester_name: string;
    review_due_at: Date | string;
    review_reason: string | null;
    reviewed_at: Date | string | null;
    reviewed_by: string | null;
    status: "approved" | "pending_review" | "rejected";
    submitted_at: Date | string;
    submitted_at_unix: number | string;
    suggested_category_name: string;
  }>(query, values);

  return rows.map(mapStoredMerchantCategorySuggestion);
};

const getSuggestionById = async (suggestionId: string) => {
  await ensureMerchantOpsReady();
  const { rows } = await getMerchantOpsPool().query<{
    business_use_case: string;
    created_category_id: string | null;
    id: string;
    nearest_category_id: string | null;
    owner_boundary: string;
    recommended_category_id: string | null;
    requester_email: string;
    requester_name: string;
    review_due_at: Date | string;
    review_reason: string | null;
    reviewed_at: Date | string | null;
    reviewed_by: string | null;
    status: "approved" | "pending_review" | "rejected";
    submitted_at: Date | string;
    submitted_at_unix: number | string;
    suggested_category_name: string;
  }>(
    `
      SELECT
        id,
        suggested_category_name,
        business_use_case,
        requester_name,
        requester_email,
        nearest_category_id,
        created_category_id,
        owner_boundary,
        recommended_category_id,
        review_due_at,
        review_reason,
        reviewed_at,
        reviewed_by,
        status,
        submitted_at,
        submitted_at_unix
      FROM ${merchantOpsTableName("merchant_category_suggestions")}
      WHERE id = $1
      LIMIT 1
    `,
    [suggestionId],
  );

  return rows[0] ? mapStoredMerchantCategorySuggestion(rows[0]) : null;
};

const getMerchantCategoriesById = async () => {
  const categories = await listMerchantCategories();
  return new Map(categories.map((category) => [category.id, category]));
};

export const listMerchantCategories = async (): Promise<MerchantCategory[]> => {
  const approvedCategories = await listApprovedMerchantCategories();
  return [...baseMerchantCategories, ...approvedCategories];
};

export const listMerchantCategorySuggestions = async (status?: string) =>
  listCategorySuggestionRecords(status);

export const listMerchantApplications = async () => {
  await ensureMerchantOpsReady();
  const { rows } = await getMerchantOpsPool().query<{
    business_description: string;
    business_name: string;
    category_id: string;
    category_name: string;
    district_name: string;
    email_address: string;
    id: string;
    owner_boundary: string;
    phone_number: string;
    policy_mode: string;
    review_sla_label: string;
    status: "pending_review";
    submitted_at: Date | string;
    submitted_at_unix: number | string;
    village_name: string;
  }>(
    `
      SELECT
        id,
        business_name,
        business_description,
        category_id,
        category_name,
        district_name,
        village_name,
        email_address,
        phone_number,
        owner_boundary,
        policy_mode,
        review_sla_label,
        status,
        submitted_at,
        submitted_at_unix
      FROM ${merchantOpsTableName("merchant_applications")}
      ORDER BY submitted_at_unix DESC
    `,
  );

  return rows.map(
    (row): StoredMerchantApplication => ({
      businessDescription: row.business_description,
      businessName: row.business_name,
      categoryId: row.category_id,
      categoryName: row.category_name,
      districtName: row.district_name,
      emailAddress: row.email_address,
      id: row.id,
      ownerBoundary: row.owner_boundary as "Merchant Operations",
      phoneNumber: row.phone_number,
      policyMode: row.policy_mode as typeof merchantCategoryReviewPolicy.selectionMode,
      reviewSlaLabel:
        row.review_sla_label as typeof merchantCategoryReviewPolicy.reviewSlaLabel,
      status: row.status,
      submittedAt: new Date(row.submitted_at).toISOString(),
      submittedAtUnix: Number(row.submitted_at_unix),
      villageName: row.village_name,
    }),
  );
};

export const createMerchantApplication = async (
  input: MerchantApplicationInput,
  context: MerchantOpsWriteContext,
) => {
  const categoryMap = await getMerchantCategoriesById();
  const selectedCategory = categoryMap.get(input.categoryId);

  if (!selectedCategory) {
    throw new MerchantOpsServiceError(
      "Merchant wajib memilih kategori dari daftar global yang tersedia.",
      "unknown_category",
      400,
    );
  }

  const submittedAt = new Date();
  const application: StoredMerchantApplication = {
    ...input,
    categoryName: selectedCategory.name,
    id: buildEntityId("merchant-application"),
    ownerBoundary: "Merchant Operations",
    policyMode: merchantCategoryReviewPolicy.selectionMode,
    reviewSlaLabel: merchantCategoryReviewPolicy.reviewSlaLabel,
    status: "pending_review",
    submittedAt: submittedAt.toISOString(),
    submittedAtUnix: Math.floor(submittedAt.getTime() / 1000),
  };

  await withMerchantOpsTransaction(async (client) => {
    await client.query(
      `
        INSERT INTO ${merchantOpsTableName("merchant_applications")} (
          id,
          business_name,
          business_description,
          category_id,
          category_name,
          district_name,
          village_name,
          email_address,
          phone_number,
          owner_boundary,
          policy_mode,
          review_sla_label,
          status,
          submitted_at,
          submitted_at_unix
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        )
      `,
      [
        application.id,
        application.businessName,
        application.businessDescription,
        application.categoryId,
        application.categoryName,
        application.districtName,
        application.villageName,
        application.emailAddress,
        application.phoneNumber,
        application.ownerBoundary,
        application.policyMode,
        application.reviewSlaLabel,
        application.status,
        application.submittedAt,
        application.submittedAtUnix,
      ],
    );

    await enqueueMerchantApplicationSubmittedEvent(client, application);
    await insertAuditEvent(client, {
      actorSubject: buildAuditSubject(input.emailAddress),
      actorType: "public-requester",
      entityId: application.id,
      entityType: "merchant_application",
      eventType: "merchant.application.submitted",
      metadata: {
        categoryId: application.categoryId,
        categoryName: application.categoryName,
        policyMode: application.policyMode,
      },
      requestId: context.requestId,
      requestScope: context.requestScope,
      result: application.status,
    });
  });

  return application;
};

export const createMerchantCategorySuggestion = async (
  input: MerchantCategorySuggestionInput,
  context: MerchantOpsWriteContext,
) => {
  const categoryMap = await getMerchantCategoriesById();
  const existingCategories = Array.from(categoryMap.values());
  const existingSuggestions = await listCategorySuggestionRecords();
  const normalizedSuggestionName = normalizeCategoryName(
    input.suggestedCategoryName,
  );

  if (
    existingCategories.some(
      (category) => normalizeCategoryName(category.name) === normalizedSuggestionName,
    )
  ) {
    throw new MerchantOpsServiceError(
      "Kategori tersebut sudah tersedia di daftar global. Merchant diminta memilih kategori yang ada.",
      "category_already_exists",
      409,
    );
  }

  if (
    existingSuggestions.some(
      (suggestion) =>
        normalizeCategoryName(suggestion.suggestedCategoryName) ===
          normalizedSuggestionName && suggestion.status !== "rejected",
    )
  ) {
    throw new MerchantOpsServiceError(
      "Usulan kategori serupa sedang diproses atau sudah disetujui sebelumnya.",
      "duplicate_category_suggestion",
      409,
    );
  }

  if (input.nearestCategoryId && !categoryMap.has(input.nearestCategoryId)) {
    throw new MerchantOpsServiceError(
      "Kategori terdekat yang dipilih tidak ditemukan di katalog global.",
      "unknown_nearest_category",
      400,
    );
  }

  const submittedAt = new Date();
  const reviewDueAt = new Date(
    submittedAt.getTime() +
      merchantCategoryReviewPolicy.reviewSlaBusinessDays * 24 * 60 * 60 * 1000,
  );

  const suggestion: StoredMerchantCategorySuggestion = {
    ...input,
    id: buildEntityId("merchant-category-suggestion"),
    ownerBoundary: "Merchant Operations",
    reviewDueAt: reviewDueAt.toISOString(),
    status: "pending_review",
    submittedAt: submittedAt.toISOString(),
    submittedAtUnix: Math.floor(submittedAt.getTime() / 1000),
  };

  await withMerchantOpsTransaction(async (client) => {
    await client.query(
      `
        INSERT INTO ${merchantOpsTableName("merchant_category_suggestions")} (
          id,
          suggested_category_name,
          business_use_case,
          requester_name,
          requester_email,
          nearest_category_id,
          created_category_id,
          owner_boundary,
          recommended_category_id,
          review_due_at,
          review_reason,
          reviewed_at,
          reviewed_by,
          status,
          submitted_at,
          submitted_at_unix
        ) VALUES (
          $1, $2, $3, $4, $5, $6, NULL, $7, NULL, $8, NULL, NULL, NULL, $9, $10, $11
        )
      `,
      [
        suggestion.id,
        suggestion.suggestedCategoryName,
        suggestion.businessUseCase,
        suggestion.requesterName,
        suggestion.requesterEmail,
        suggestion.nearestCategoryId ?? null,
        suggestion.ownerBoundary,
        suggestion.reviewDueAt,
        suggestion.status,
        suggestion.submittedAt,
        suggestion.submittedAtUnix,
      ],
    );

    await enqueueMerchantCategorySuggestionSubmittedEvent(client, suggestion);
    await insertAuditEvent(client, {
      actorSubject: buildAuditSubject(input.requesterEmail),
      actorType: "public-requester",
      entityId: suggestion.id,
      entityType: "merchant_category_suggestion",
      eventType: "merchant.category-suggestion.submitted",
      metadata: {
        nearestCategoryId: suggestion.nearestCategoryId ?? null,
        suggestedCategoryName: suggestion.suggestedCategoryName,
      },
      requestId: context.requestId,
      requestScope: context.requestScope,
      result: suggestion.status,
    });
  });

  return suggestion;
};

export const reviewMerchantCategorySuggestion = async (
  suggestionId: string,
  input: MerchantCategorySuggestionReviewInput,
  context: MerchantOpsReviewerContext,
) => {
  const suggestion = await getSuggestionById(suggestionId);

  if (!suggestion) {
    throw new MerchantOpsServiceError(
      "Usulan kategori tidak ditemukan.",
      "unknown_category_suggestion",
      404,
    );
  }

  if (suggestion.status !== "pending_review") {
    throw new MerchantOpsServiceError(
      "Usulan kategori ini sudah pernah direview sebelumnya.",
      "suggestion_already_reviewed",
      409,
    );
  }

  const categoryMap = await getMerchantCategoriesById();
  const reviewedAt = new Date().toISOString();

  if (input.decision === "rejected") {
    if (!input.recommendedCategoryId || !categoryMap.has(input.recommendedCategoryId)) {
      throw new MerchantOpsServiceError(
        "Saat menolak usulan, reviewer wajib memilih kategori terdekat yang sudah ada.",
        "invalid_recommended_category",
        400,
      );
    }

    const rejectedSuggestion: StoredMerchantCategorySuggestion = {
      ...suggestion,
      recommendedCategoryId: input.recommendedCategoryId,
      reviewReason: input.reviewReason,
      reviewedAt,
      reviewedBy: context.reviewerDisplay,
      status: "rejected",
    };

    await withMerchantOpsTransaction(async (client) => {
      await client.query(
        `
          UPDATE ${merchantOpsTableName("merchant_category_suggestions")}
          SET
            recommended_category_id = $2,
            review_reason = $3,
            reviewed_at = $4,
            reviewed_by = $5,
            status = $6
          WHERE id = $1
        `,
        [
          rejectedSuggestion.id,
          rejectedSuggestion.recommendedCategoryId,
          rejectedSuggestion.reviewReason,
          rejectedSuggestion.reviewedAt,
          rejectedSuggestion.reviewedBy,
          rejectedSuggestion.status,
        ],
      );

      await enqueueMerchantCategorySuggestionReviewedEvent(client, {
        suggestedCategory: null,
        suggestion: rejectedSuggestion,
      });
      await insertAuditEvent(client, {
        actorDisplay: context.reviewerDisplay,
        actorSubject: context.reviewerSubject,
        actorType: "internal-reviewer",
        entityId: rejectedSuggestion.id,
        entityType: "merchant_category_suggestion",
        eventType: "merchant.category-suggestion.reviewed",
        metadata: {
          decision: input.decision,
          recommendedCategoryId: rejectedSuggestion.recommendedCategoryId,
        },
        requestId: context.requestId,
        requestScope: context.requestScope,
        result: rejectedSuggestion.status,
      });
    });

    return {
      suggestion: rejectedSuggestion,
      suggestedCategory: null,
    };
  }

  const normalizedSuggestionName = normalizeCategoryName(
    suggestion.suggestedCategoryName,
  );

  if (
    Array.from(categoryMap.values()).some(
      (category) => normalizeCategoryName(category.name) === normalizedSuggestionName,
    )
  ) {
    throw new MerchantOpsServiceError(
      "Nama kategori yang diusulkan sudah ada di katalog global.",
      "category_already_exists",
      409,
    );
  }

  const suggestedCategory: StoredMerchantCategory = {
    id: `merchant-category-${slugify(suggestion.suggestedCategoryName)}`,
    name: suggestion.suggestedCategoryName,
    slug: slugify(suggestion.suggestedCategoryName),
    description: `Kategori global hasil review Merchant Operations untuk use case: ${suggestion.businessUseCase}`,
    examples: suggestion.nearestCategoryId
      ? [categoryMap.get(suggestion.nearestCategoryId)?.name ?? "kategori terdekat"]
      : [],
    source: "approved_suggestion",
    createdAt: reviewedAt,
    createdBySuggestionId: suggestion.id,
    ownerBoundary: "Merchant Operations",
  };

  const approvedSuggestion: StoredMerchantCategorySuggestion = {
    ...suggestion,
    createdCategoryId: suggestedCategory.id,
    reviewReason: input.reviewReason,
    reviewedAt,
    reviewedBy: context.reviewerDisplay,
    status: "approved",
  };

  await withMerchantOpsTransaction(async (client) => {
    await client.query(
      `
        INSERT INTO ${merchantOpsTableName("merchant_categories")} (
          id,
          name,
          slug,
          description,
          examples,
          source,
          created_at,
          created_by_suggestion_id,
          owner_boundary
        ) VALUES (
          $1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9
        )
      `,
      [
        suggestedCategory.id,
        suggestedCategory.name,
        suggestedCategory.slug,
        suggestedCategory.description,
        JSON.stringify(suggestedCategory.examples),
        suggestedCategory.source,
        suggestedCategory.createdAt,
        suggestedCategory.createdBySuggestionId,
        suggestedCategory.ownerBoundary,
      ],
    );

    await client.query(
      `
        UPDATE ${merchantOpsTableName("merchant_category_suggestions")}
        SET
          created_category_id = $2,
          review_reason = $3,
          reviewed_at = $4,
          reviewed_by = $5,
          status = $6
        WHERE id = $1
      `,
      [
        approvedSuggestion.id,
        approvedSuggestion.createdCategoryId,
        approvedSuggestion.reviewReason,
        approvedSuggestion.reviewedAt,
        approvedSuggestion.reviewedBy,
        approvedSuggestion.status,
      ],
    );

    await enqueueMerchantCategorySuggestionReviewedEvent(client, {
      suggestedCategory,
      suggestion: approvedSuggestion,
    });
    await insertAuditEvent(client, {
      actorDisplay: context.reviewerDisplay,
      actorSubject: context.reviewerSubject,
      actorType: "internal-reviewer",
      entityId: approvedSuggestion.id,
      entityType: "merchant_category_suggestion",
      eventType: "merchant.category-suggestion.reviewed",
      metadata: {
        createdCategoryId: suggestedCategory.id,
        decision: input.decision,
      },
      requestId: context.requestId,
      requestScope: context.requestScope,
      result: approvedSuggestion.status,
    });
  });

  return {
    suggestion: approvedSuggestion,
    suggestedCategory,
  };
};

export const checkMerchantOpsHealth = async () => {
  await ensureMerchantOpsReady();
  await getMerchantOpsPool().query("SELECT 1");
};

export const getMerchantCategoryById = async (categoryId: string) => {
  const categories = await listMerchantCategories();
  return categories.find((category) => category.id === categoryId) ?? null;
};

export const getNearestBaseMerchantCategory = (categoryId?: string) => {
  if (!categoryId) {
    return null;
  }

  return findBaseMerchantCategoryById(categoryId) ?? null;
};

export { closeMerchantOpsPool } from "./db.ts";
