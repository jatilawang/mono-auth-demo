const serviceUrl = new URL(
  process.env.MERCHANT_OPS_SERVICE_URL ?? "http://127.0.0.1:4001",
);
const serviceAuthToken =
  process.env.MERCHANT_OPS_SERVICE_AUTH_TOKEN ??
  "replace-this-merchant-ops-service-token";
const internalReviewScope = "internal-review";
const publicOnboardingScope = "public-onboarding";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizedServiceUrl = new URL(serviceUrl.toString());
normalizedServiceUrl.pathname = "/";
normalizedServiceUrl.search = "";
normalizedServiceUrl.hash = "";

const buildUrl = (path) =>
  new URL(path.replace(/^\//, ""), normalizedServiceUrl);

const request = async (path, init = {}) => {
  const response = await fetch(buildUrl(path), {
    ...init,
    headers: {
      accept: "application/json",
      authorization: `Bearer ${serviceAuthToken}`,
      "x-merchant-ops-scope": init.scope ?? publicOnboardingScope,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => null);

  return { payload, response };
};

const expectOk = async (path, init = {}) => {
  const { payload, response } = await request(path, init);

  if (!response.ok) {
    throw new Error(
      `Request failed for ${path} with ${response.status}: ${JSON.stringify(payload)}`,
    );
  }

  return { payload, response };
};

const waitForHealth = async () => {
  const deadline = Date.now() + 60_000;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(buildUrl("/healthz"), { method: "HEAD" });

      if (response.ok) {
        return;
      }
    } catch {}

    await wait(1_000);
  }

  throw new Error("merchant-ops-svc did not become healthy within 60 seconds");
};

await waitForHealth();

const { payload: categoriesPayload } = await expectOk("/merchant-categories");
const firstCategory = categoriesPayload?.categories?.[0];

if (!firstCategory?.id) {
  throw new Error("Expected merchant categories response to include at least one category");
}

const { payload: applicationPayload } = await expectOk("/merchant-applications", {
  body: JSON.stringify({
    businessDescription: "Toko kelontong rumahan dengan fokus kebutuhan harian warga.",
    businessName: "Warung Operasional Mono",
    categoryId: firstCategory.id,
    districtName: "Sukamaju",
    emailAddress: "owner.merchant.ops@example.com",
    phoneNumber: "081234567890",
    villageName: "Sukamakmur",
  }),
  method: "POST",
});

if (applicationPayload?.application?.categoryId !== firstCategory.id) {
  throw new Error("Expected created merchant application to persist selected category");
}

const suggestionName = `Kategori E2E ${Date.now()}`;

const { payload: suggestionPayload } = await expectOk(
  "/merchant-category-suggestions",
  {
    body: JSON.stringify({
      businessUseCase:
        "Produk ini menggabungkan layanan refill kebutuhan rumah tangga dengan penjadwalan lokal.",
      nearestCategoryId: firstCategory.id,
      requesterEmail: "reviewer.merchant.ops@example.com",
      requesterName: "Reviewer Merchant Ops",
      suggestedCategoryName: suggestionName,
    }),
    method: "POST",
  },
);

const suggestionId = suggestionPayload?.suggestion?.id;

if (!suggestionId) {
  throw new Error("Expected merchant category suggestion response to include an id");
}

const { payload: pendingSuggestionsPayload } = await expectOk(
  "/merchant-category-suggestions?status=pending_review",
  { scope: internalReviewScope },
);

if (
  !pendingSuggestionsPayload?.suggestions?.some(
    (suggestion) => suggestion.id === suggestionId,
  )
) {
  throw new Error("Expected pending suggestions list to include the created suggestion");
}

const { payload: reviewPayload } = await expectOk(
  `/merchant-category-suggestions/${suggestionId}/review`,
  {
    body: JSON.stringify({
      decision: "approved",
      reviewReason: "Use case baru valid dan perlu masuk katalog global.",
    }),
    headers: {
      "x-merchant-ops-actor-display": "Merchant Ops E2E",
      "x-merchant-ops-actor-subject": "merchant-ops-e2e-reviewer",
    },
    method: "PATCH",
    scope: internalReviewScope,
  },
);

if (reviewPayload?.suggestion?.status !== "approved") {
  throw new Error("Expected review flow to approve the created suggestion");
}

const { payload: updatedCategoriesPayload } = await expectOk("/merchant-categories");

if (
  !updatedCategoriesPayload?.categories?.some(
    (category) => category.name === suggestionName,
  )
) {
  throw new Error("Expected approved suggestion to appear in merchant categories");
}

console.log(
  JSON.stringify({
    applicationId: applicationPayload.application.id,
    approvedSuggestionId: suggestionId,
    categoryCount: updatedCategoriesPayload.categories.length,
    status: "ok",
  }),
);
