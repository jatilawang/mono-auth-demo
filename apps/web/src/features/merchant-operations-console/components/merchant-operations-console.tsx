"use client";

import { useEffect, useMemo, useState } from "react";

import styles from "./merchant-operations-console.module.css";

type MerchantCategory = {
  id: string;
  name: string;
  slug: string;
  source: "approved_suggestion" | "seed";
};

type MerchantApplication = {
  businessDescription: string;
  businessName: string;
  categoryName: string;
  districtName: string;
  emailAddress: string;
  id: string;
  phoneNumber: string;
  reviewSlaLabel: string;
  status: string;
  submittedAt: string;
  villageName: string;
};

type MerchantCategorySuggestion = {
  businessUseCase: string;
  createdCategoryId?: string;
  id: string;
  nearestCategoryId?: string;
  recommendedCategoryId?: string;
  requesterEmail: string;
  requesterName: string;
  reviewDueAt: string;
  reviewReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  status: "approved" | "pending_review" | "rejected";
  suggestedCategoryName: string;
  submittedAt: string;
};

type ReviewDecision = "approved" | "rejected";

type ReviewFormState = {
  decision: ReviewDecision;
  recommendedCategoryId: string;
  reviewReason: string;
};

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const defaultReviewForm = (): ReviewFormState => ({
  decision: "approved",
  recommendedCategoryId: "",
  reviewReason: "",
});

export function MerchantOperationsConsole() {
  const [applications, setApplications] = useState<MerchantApplication[]>([]);
  const [categories, setCategories] = useState<MerchantCategory[]>([]);
  const [suggestions, setSuggestions] = useState<MerchantCategorySuggestion[]>([]);
  const [consoleState, setConsoleState] = useState<"error" | "loading" | "ready">(
    "loading",
  );
  const [consoleError, setConsoleError] = useState("");
  const [reviewForms, setReviewForms] = useState<Record<string, ReviewFormState>>(
    {},
  );
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [reviewSavingIds, setReviewSavingIds] = useState<Record<string, boolean>>(
    {},
  );

  const pendingSuggestions = useMemo(
    () => suggestions.filter((suggestion) => suggestion.status === "pending_review"),
    [suggestions],
  );

  useEffect(() => {
    const loadConsoleData = async () => {
      try {
        setConsoleState("loading");
        const [applicationsResponse, categoriesResponse, suggestionsResponse] =
          await Promise.all([
            fetch("/api/merchant-applications", { cache: "no-store" }),
            fetch("/api/merchant-categories", { cache: "no-store" }),
            fetch("/api/merchant-category-suggestions", { cache: "no-store" }),
          ]);

        const applicationsPayload = (await applicationsResponse.json()) as {
          applications?: MerchantApplication[];
          message?: string;
        };
        const categoriesPayload = (await categoriesResponse.json()) as {
          categories?: MerchantCategory[];
          message?: string;
        };
        const suggestionsPayload = (await suggestionsResponse.json()) as {
          message?: string;
          suggestions?: MerchantCategorySuggestion[];
        };

        if (!applicationsResponse.ok || !applicationsPayload.applications) {
          throw new Error(
            applicationsPayload.message ??
              "Gagal memuat daftar pengajuan merchant.",
          );
        }

        if (!categoriesResponse.ok || !categoriesPayload.categories) {
          throw new Error(
            categoriesPayload.message ?? "Gagal memuat kategori merchant.",
          );
        }

        if (!suggestionsResponse.ok || !suggestionsPayload.suggestions) {
          throw new Error(
            suggestionsPayload.message ?? "Gagal memuat usulan kategori.",
          );
        }

        setApplications(applicationsPayload.applications);
        setCategories(categoriesPayload.categories);
        setSuggestions(suggestionsPayload.suggestions);
        setReviewForms(
          Object.fromEntries(
            suggestionsPayload.suggestions.map((suggestion) => [
              suggestion.id,
              {
                ...defaultReviewForm(),
                recommendedCategoryId: suggestion.nearestCategoryId ?? "",
              },
            ]),
          ),
        );
        setConsoleState("ready");
      } catch (error) {
        setConsoleState("error");
        setConsoleError(
          error instanceof Error
            ? error.message
            : "Terjadi kegagalan saat memuat console merchant operations.",
        );
      }
    };

    void loadConsoleData();
  }, []);

  const updateReviewForm = (
    suggestionId: string,
    field: keyof ReviewFormState,
    value: string,
  ) => {
    setReviewForms((current) => ({
      ...current,
      [suggestionId]: {
        ...(current[suggestionId] ?? defaultReviewForm()),
        [field]: value,
      },
    }));
    setReviewErrors((current) => ({ ...current, [suggestionId]: "" }));
  };

  const submitReview = async (suggestionId: string) => {
    const form = reviewForms[suggestionId] ?? defaultReviewForm();

    if (!form.reviewReason.trim()) {
      setReviewErrors((current) => ({
        ...current,
        [suggestionId]: "Alasan review wajib diisi.",
      }));
      return;
    }

    if (form.decision === "rejected" && !form.recommendedCategoryId) {
      setReviewErrors((current) => ({
        ...current,
        [suggestionId]: "Kategori terdekat wajib dipilih saat usulan ditolak.",
      }));
      return;
    }

    try {
      setReviewSavingIds((current) => ({ ...current, [suggestionId]: true }));
      setReviewErrors((current) => ({ ...current, [suggestionId]: "" }));

      const response = await fetch(
        `/api/merchant-category-suggestions/${suggestionId}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            decision: form.decision,
            recommendedCategoryId:
              form.decision === "rejected"
                ? form.recommendedCategoryId
                : undefined,
            reviewReason: form.reviewReason,
          }),
        },
      );

      const payload = (await response.json()) as {
        message?: string;
        suggestedCategory?: MerchantCategory;
        suggestion?: MerchantCategorySuggestion;
      };

      if (!response.ok || !payload.suggestion) {
        throw new Error(
          payload.message ?? "Terjadi kegagalan saat menyimpan hasil review.",
        );
      }

      setSuggestions((current) =>
        current.map((suggestion) =>
          suggestion.id === suggestionId ? payload.suggestion! : suggestion,
        ),
      );

      if (payload.suggestedCategory) {
        setCategories((current) => [...current, payload.suggestedCategory!]);
      }
    } catch (error) {
      setReviewErrors((current) => ({
        ...current,
        [suggestionId]:
          error instanceof Error
            ? error.message
            : "Terjadi kegagalan saat menyimpan review.",
      }));
    } finally {
      setReviewSavingIds((current) => ({ ...current, [suggestionId]: false }));
    }
  };

  if (consoleState === "loading") {
    return (
      <section className={styles.panel}>
        <h2>Merchant Operations Console</h2>
        <p>Memuat daftar pengajuan merchant dan review kategori...</p>
      </section>
    );
  }

  if (consoleState === "error") {
    return (
      <section className={styles.panel}>
        <h2>Merchant Operations Console</h2>
        <div className={styles.errorBox}>{consoleError}</div>
      </section>
    );
  }

  return (
    <div className={styles.consoleGrid}>
      <section className={styles.panel}>
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.eyebrow}>Internal review</p>
            <h2>Usulan kategori menunggu review</h2>
          </div>
          <span className={styles.metricPill}>
            {pendingSuggestions.length} pending
          </span>
        </div>

        {pendingSuggestions.length > 0 ? (
          <div className={styles.stack}>
            {pendingSuggestions.map((suggestion) => {
              const form = reviewForms[suggestion.id] ?? defaultReviewForm();
              return (
                <article key={suggestion.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div>
                      <h3>{suggestion.suggestedCategoryName}</h3>
                      <p>
                        Diajukan oleh {suggestion.requesterName} ·{" "}
                        {formatDateTime(suggestion.submittedAt)}
                      </p>
                    </div>
                    <span className={styles.statusPending}>pending review</span>
                  </div>

                  <div className={styles.metaGrid}>
                    <div>
                      <span className={styles.metaLabel}>Use case</span>
                      <strong>{suggestion.businessUseCase}</strong>
                    </div>
                    <div>
                      <span className={styles.metaLabel}>Email</span>
                      <strong>{suggestion.requesterEmail}</strong>
                    </div>
                    <div>
                      <span className={styles.metaLabel}>Review due</span>
                      <strong>{formatDateTime(suggestion.reviewDueAt)}</strong>
                    </div>
                    <div>
                      <span className={styles.metaLabel}>Kategori terdekat</span>
                      <strong>
                        {categories.find(
                          (category) =>
                            category.id === suggestion.nearestCategoryId,
                        )?.name ?? "-"}
                      </strong>
                    </div>
                  </div>

                  <div className={styles.formGrid}>
                    <div className={styles.field}>
                      <label>Keputusan</label>
                      <select
                        value={form.decision}
                        onChange={(event) =>
                          updateReviewForm(
                            suggestion.id,
                            "decision",
                            event.target.value,
                          )
                        }
                      >
                        <option value="approved">Setujui</option>
                        <option value="rejected">Tolak</option>
                      </select>
                    </div>

                    <div className={styles.field}>
                      <label>Kategori terdekat</label>
                      <select
                        value={form.recommendedCategoryId}
                        onChange={(event) =>
                          updateReviewForm(
                            suggestion.id,
                            "recommendedCategoryId",
                            event.target.value,
                          )
                        }
                        disabled={form.decision !== "rejected"}
                      >
                        <option value="">Pilih kategori</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.field}>
                      <label>Reviewer</label>
                      <input
                        type="text"
                        value="Diambil dari session reviewer aktif"
                        disabled
                        readOnly
                      />
                    </div>

                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label>Alasan review</label>
                      <textarea
                        value={form.reviewReason}
                        onChange={(event) =>
                          updateReviewForm(
                            suggestion.id,
                            "reviewReason",
                            event.target.value,
                          )
                        }
                        placeholder="Tulis alasan approval atau penolakan."
                      />
                    </div>
                  </div>

                  {reviewErrors[suggestion.id] && (
                    <div className={styles.errorBox}>
                      {reviewErrors[suggestion.id]}
                    </div>
                  )}

                  <div className={styles.cardActions}>
                    <button
                      className={styles.primaryButton}
                      onClick={() => {
                        void submitReview(suggestion.id);
                      }}
                      disabled={Boolean(reviewSavingIds[suggestion.id])}
                    >
                      {reviewSavingIds[suggestion.id]
                        ? "Menyimpan..."
                        : "Simpan hasil review"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>
            Tidak ada usulan kategori yang menunggu review.
          </div>
        )}
      </section>

      <section className={styles.panel}>
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.eyebrow}>Inbound merchant</p>
            <h2>Daftar pengajuan merchant</h2>
          </div>
          <span className={styles.metricPill}>{applications.length} pengajuan</span>
        </div>

        {applications.length > 0 ? (
          <div className={styles.stack}>
            {applications.map((application) => (
              <article key={application.id} className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <h3>{application.businessName}</h3>
                    <p>{application.categoryName}</p>
                  </div>
                  <span className={styles.statusNeutral}>
                    {application.status}
                  </span>
                </div>

                <p className={styles.description}>
                  {application.businessDescription}
                </p>

                <div className={styles.metaGrid}>
                  <div>
                    <span className={styles.metaLabel}>Lokasi</span>
                    <strong>
                      {application.villageName}, {application.districtName}
                    </strong>
                  </div>
                  <div>
                    <span className={styles.metaLabel}>Kontak</span>
                    <strong>{application.phoneNumber}</strong>
                  </div>
                  <div>
                    <span className={styles.metaLabel}>Email</span>
                    <strong>{application.emailAddress}</strong>
                  </div>
                  <div>
                    <span className={styles.metaLabel}>SLA</span>
                    <strong>{application.reviewSlaLabel}</strong>
                  </div>
                  <div>
                    <span className={styles.metaLabel}>Dikirim</span>
                    <strong>{formatDateTime(application.submittedAt)}</strong>
                  </div>
                  <div>
                    <span className={styles.metaLabel}>ID</span>
                    <strong>{application.id}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            Belum ada pengajuan merchant yang masuk.
          </div>
        )}
      </section>
    </div>
  );
}
