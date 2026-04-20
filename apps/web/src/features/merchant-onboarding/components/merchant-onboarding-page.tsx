"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { MerchantCategory } from "@repo/merchant-ops-contract";

import { Header } from "@/features/storefront/components/header";

import styles from "./merchant-onboarding-page.module.css";

type MerchantApplicationForm = {
  businessDescription: string;
  businessName: string;
  categoryId: string;
  districtName: string;
  emailAddress: string;
  phoneNumber: string;
  villageName: string;
};

type MerchantCategorySuggestionForm = {
  businessUseCase: string;
  nearestCategoryId: string;
  requesterEmail: string;
  requesterName: string;
  suggestedCategoryName: string;
};

type MerchantCategoryPolicy = {
  reviewSlaBusinessDays: number;
  reviewSlaLabel: string;
  selectionMode: string;
  teamOwner: string;
};

type MerchantApplicationRecord = {
  categoryName: string;
  id: string;
  reviewSlaLabel: string;
  status: string;
  submittedAt: string;
};

type MerchantCategorySuggestionRecord = {
  id: string;
  reviewDueAt: string;
  status: string;
  suggestedCategoryName: string;
};

const defaultMerchantCategoryPolicy: MerchantCategoryPolicy = {
  reviewSlaBusinessDays: 2,
  reviewSlaLabel: "1x2 hari",
  selectionMode: "fixed_catalog_only",
  teamOwner: "Merchant Operations",
};

const onboardingPolicySteps = [
  {
    step: "1. Platform menyediakan daftar kategori tetap (20–30 kategori)",
    description: "Mencakup mayoritas usaha yang mungkin ada di satu kecamatan.",
  },
  {
    step: "2. Merchant wajib memilih dari daftar tersebut",
    description: "Pengajuan merchant tidak menerima kategori buatan sendiri.",
  },
  {
    step: "3. Jika belum ada yang sesuai, merchant mengusulkan kategori baru",
    description: "Usulan dikirim lewat formulir terpisah dan tidak langsung mengubah katalog.",
  },
  {
    step: "4. Platform review usulan dalam 1x2 hari",
    description: "Kategori yang layak dan belum ada akan ditambahkan ke daftar global.",
  },
  {
    step: "5. Usulan yang ditolak mendapat alasan dan kategori terdekat",
    description: "Merchant diminta memilih kategori global yang paling relevan.",
  },
];

export function MerchantOnboardingPage() {
  const [step, setStep] = useState(1);
  const [availableCategories, setAvailableCategories] = useState<
    MerchantCategory[]
  >([]);
  const [categoryPolicy, setCategoryPolicy] = useState<MerchantCategoryPolicy>(
    defaultMerchantCategoryPolicy,
  );
  const [catalogState, setCatalogState] = useState<"error" | "loading" | "ready">(
    "loading",
  );
  const [requestError, setRequestError] = useState("");
  const [suggestionError, setSuggestionError] = useState("");
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const [submittingSuggestion, setSubmittingSuggestion] = useState(false);
  const [isSuggestionFormOpen, setIsSuggestionFormOpen] = useState(false);
  const [submittedApplication, setSubmittedApplication] =
    useState<MerchantApplicationRecord | null>(null);
  const [submittedSuggestion, setSubmittedSuggestion] =
    useState<MerchantCategorySuggestionRecord | null>(null);
  const [applicationErrors, setApplicationErrors] = useState<
    Partial<Record<keyof MerchantApplicationForm, string>>
  >({});
  const [suggestionErrors, setSuggestionErrors] = useState<
    Partial<Record<keyof MerchantCategorySuggestionForm, string>>
  >({});
  const [applicationForm, setApplicationForm] = useState<MerchantApplicationForm>({
    businessDescription: "",
    businessName: "",
    categoryId: "",
    districtName: "Kec. Sukamaju",
    emailAddress: "",
    phoneNumber: "",
    villageName: "",
  });
  const [categorySuggestionForm, setCategorySuggestionForm] =
    useState<MerchantCategorySuggestionForm>({
      businessUseCase: "",
      nearestCategoryId: "",
      requesterEmail: "",
      requesterName: "",
      suggestedCategoryName: "",
    });

  useEffect(() => {
    const loadMerchantCategories = async () => {
      try {
        setCatalogState("loading");
        const response = await fetch("/api/merchant-categories", {
          cache: "no-store",
        });
        const payload = (await response.json()) as {
          categories?: MerchantCategory[];
          message?: string;
          policy?: MerchantCategoryPolicy;
        };

        if (!response.ok || !payload.categories) {
          throw new Error(
            payload.message ?? "Gagal memuat katalog kategori merchant.",
          );
        }

        setAvailableCategories(payload.categories);
        if (payload.policy) {
          setCategoryPolicy(payload.policy);
        }
        setCatalogState("ready");
      } catch (error) {
        setCatalogState("error");
        setRequestError(
          error instanceof Error
            ? error.message
            : "Gagal memuat kategori merchant.",
        );
      }
    };

    void loadMerchantCategories();
  }, []);

  const selectedCategory = availableCategories.find(
    (category) => category.id === applicationForm.categoryId,
  );

  const updateApplicationForm = (
    field: keyof MerchantApplicationForm,
    value: string,
  ) => {
    setApplicationForm((current) => ({ ...current, [field]: value }));
    setApplicationErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  };

  const updateCategorySuggestionForm = (
    field: keyof MerchantCategorySuggestionForm,
    value: string,
  ) => {
    setCategorySuggestionForm((current) => ({ ...current, [field]: value }));
    setSuggestionErrors((current) => ({ ...current, [field]: undefined }));
    setSuggestionError("");
  };

  const validateApplicationStepOne = () => {
    const nextErrors: Partial<Record<keyof MerchantApplicationForm, string>> = {};

    if (!applicationForm.businessName.trim()) {
      nextErrors.businessName = "Nama usaha wajib diisi.";
    }
    if (!applicationForm.businessDescription.trim()) {
      nextErrors.businessDescription = "Deskripsi usaha wajib diisi.";
    }
    if (!applicationForm.categoryId) {
      nextErrors.categoryId = "Kategori wajib dipilih dari daftar global.";
    }
    if (!applicationForm.districtName.trim()) {
      nextErrors.districtName = "Kecamatan wajib diisi.";
    }
    if (!applicationForm.villageName.trim()) {
      nextErrors.villageName = "Desa atau kelurahan wajib diisi.";
    }

    setApplicationErrors((current) => ({ ...current, ...nextErrors }));
    return Object.keys(nextErrors).length === 0;
  };

  const validateApplicationStepTwo = () => {
    const nextErrors: Partial<Record<keyof MerchantApplicationForm, string>> = {};

    if (!applicationForm.phoneNumber.trim()) {
      nextErrors.phoneNumber = "Nomor telepon wajib diisi.";
    }
    if (!applicationForm.emailAddress.trim()) {
      nextErrors.emailAddress = "Email wajib diisi.";
    } else if (!/\S+@\S+\.\S+/.test(applicationForm.emailAddress)) {
      nextErrors.emailAddress = "Format email tidak valid.";
    }

    setApplicationErrors((current) => ({ ...current, ...nextErrors }));
    return Object.keys(nextErrors).length === 0;
  };

  const validateCategorySuggestion = () => {
    const nextErrors: Partial<Record<keyof MerchantCategorySuggestionForm, string>> =
      {};

    if (!categorySuggestionForm.suggestedCategoryName.trim()) {
      nextErrors.suggestedCategoryName = "Nama kategori usulan wajib diisi.";
    }
    if (!categorySuggestionForm.businessUseCase.trim()) {
      nextErrors.businessUseCase = "Use case usaha wajib dijelaskan.";
    }
    if (!categorySuggestionForm.requesterName.trim()) {
      nextErrors.requesterName = "Nama pengusul wajib diisi.";
    }
    if (!categorySuggestionForm.requesterEmail.trim()) {
      nextErrors.requesterEmail = "Email pengusul wajib diisi.";
    } else if (!/\S+@\S+\.\S+/.test(categorySuggestionForm.requesterEmail)) {
      nextErrors.requesterEmail = "Format email pengusul tidak valid.";
    }

    setSuggestionErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleApplicationSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (step === 1) {
      if (validateApplicationStepOne()) {
        setStep(2);
      }
      return;
    }

    if (!validateApplicationStepTwo()) {
      return;
    }

    try {
      setSubmittingApplication(true);
      setRequestError("");
      const response = await fetch("/api/merchant-applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(applicationForm),
      });
      const payload = (await response.json()) as {
        application?: MerchantApplicationRecord;
        message?: string;
      };

      if (!response.ok || !payload.application) {
        throw new Error(
          payload.message ?? "Gagal mengirim pengajuan merchant.",
        );
      }

      setSubmittedApplication(payload.application);
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Terjadi kegagalan saat mengirim pengajuan merchant.",
      );
    } finally {
      setSubmittingApplication(false);
    }
  };

  const handleCategorySuggestionSubmit = async () => {
    if (!validateCategorySuggestion()) {
      return;
    }

    try {
      setSubmittingSuggestion(true);
      setSuggestionError("");
      const response = await fetch("/api/merchant-category-suggestions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...categorySuggestionForm,
          nearestCategoryId:
            categorySuggestionForm.nearestCategoryId || undefined,
        }),
      });
      const payload = (await response.json()) as {
        message?: string;
        suggestion?: MerchantCategorySuggestionRecord;
      };

      if (!response.ok || !payload.suggestion) {
        throw new Error(
          payload.message ?? "Gagal mengirim usulan kategori baru.",
        );
      }

      setSubmittedSuggestion(payload.suggestion);
      setIsSuggestionFormOpen(false);
      setCategorySuggestionForm({
        businessUseCase: "",
        nearestCategoryId: "",
        requesterEmail: "",
        requesterName: "",
        suggestedCategoryName: "",
      });
    } catch (error) {
      setSuggestionError(
        error instanceof Error
          ? error.message
          : "Terjadi kegagalan saat mengirim usulan kategori.",
      );
    } finally {
      setSubmittingSuggestion(false);
    }
  };

  if (submittedApplication) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.success}>
            <div className={styles.successIcon}>🏪</div>
            <h1>Pengajuan merchant berhasil dikirim</h1>
            <p>
              Merchant Anda masuk ke antrean review {submittedApplication.reviewSlaLabel} oleh tim{" "}
              {categoryPolicy.teamOwner}. Kategori tetap yang dipilih akan menjadi
              acuan verifikasi awal.
            </p>

            <div className={styles.storePreview}>
              <h3>Ringkasan pengajuan</h3>
              <div className={styles.previewCard}>
                <div className={styles.previewLogo}>
                  {applicationForm.businessName.charAt(0).toUpperCase()}
                </div>
                <h4>{applicationForm.businessName}</h4>
                <p>{applicationForm.businessDescription}</p>
                <span className={styles.category}>{submittedApplication.categoryName}</span>
                <span className={styles.metaPill}>
                  ID {submittedApplication.id}
                </span>
                <span className={styles.metaPill}>
                  Status {submittedApplication.status}
                </span>
              </div>
            </div>

            {submittedSuggestion && (
              <div className={styles.suggestionSuccess}>
                <h3>Usulan kategori juga tercatat</h3>
                <p>
                  Usulan <strong>{submittedSuggestion.suggestedCategoryName}</strong>{" "}
                  akan direview maksimal {categoryPolicy.reviewSlaLabel}. Bila
                  ditolak, platform akan memberi alasan dan kategori terdekat yang
                  harus dipilih.
                </p>
              </div>
            )}

            <div className={styles.actions}>
              <Link href="/" className={styles.homeBtn}>
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.header}>
          <h1>Daftarkan Merchant Kecamatan</h1>
          <p>
            Onboarding merchant mengikuti katalog kategori tetap yang dimiliki tim{" "}
            {categoryPolicy.teamOwner}.
          </p>
        </div>

        <div className={styles.policyCard}>
          <h2>Kebijakan Kategori Merchant</h2>
          <div className={styles.policyList}>
            {onboardingPolicySteps.map((item) => (
              <div key={item.step} className={styles.policyItem}>
                <strong>{item.step}</strong>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.steps}>
          <div className={`${styles.step} ${step >= 1 ? styles.active : ""}`}>
            <span className={styles.stepNum}>1</span>
            <span>Info Merchant</span>
          </div>
          <div className={styles.stepLine}></div>
          <div className={`${styles.step} ${step >= 2 ? styles.active : ""}`}>
            <span className={styles.stepNum}>2</span>
            <span>Kontak & Verifikasi</span>
          </div>
        </div>

        {catalogState === "loading" && (
          <div className={styles.loadingCard}>Memuat katalog kategori merchant...</div>
        )}

        {catalogState === "error" && (
          <div className={styles.errorCard}>
            <strong>Gagal memuat kategori.</strong>
            <p>{requestError}</p>
          </div>
        )}

        {catalogState === "ready" && (
          <>
            <form onSubmit={handleApplicationSubmit} className={styles.form}>
              {step === 1 && (
                <div className={styles.formSection}>
                  <h2>Informasi Merchant</h2>

                  <div className={styles.field}>
                    <label>Nama Merchant *</label>
                    <input
                      type="text"
                      value={applicationForm.businessName}
                      onChange={(event) =>
                        updateApplicationForm("businessName", event.target.value)
                      }
                      placeholder="Contoh: Warung Tani Sukamaju"
                      className={applicationErrors.businessName ? styles.error : ""}
                    />
                    {applicationErrors.businessName && (
                      <span className={styles.errorMsg}>
                        {applicationErrors.businessName}
                      </span>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label>Deskripsi Merchant *</label>
                    <textarea
                      value={applicationForm.businessDescription}
                      onChange={(event) =>
                        updateApplicationForm(
                          "businessDescription",
                          event.target.value,
                        )
                      }
                      placeholder="Jelaskan aktivitas usaha, produk utama, dan pelanggan yang dilayani."
                      className={
                        applicationErrors.businessDescription ? styles.error : ""
                      }
                    />
                    {applicationErrors.businessDescription && (
                      <span className={styles.errorMsg}>
                        {applicationErrors.businessDescription}
                      </span>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label>Kategori Global *</label>
                    <select
                      value={applicationForm.categoryId}
                      onChange={(event) =>
                        updateApplicationForm("categoryId", event.target.value)
                      }
                      className={applicationErrors.categoryId ? styles.error : ""}
                    >
                      <option value="">Pilih kategori global</option>
                      {availableCategories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    <span className={styles.hint}>
                      Merchant wajib memilih kategori dari daftar tetap. Kategori
                      baru tidak dapat diinput langsung di form merchant.
                    </span>
                    {selectedCategory && (
                      <div className={styles.notice}>
                        <strong>{selectedCategory.name}</strong>
                        <p>{selectedCategory.description}</p>
                      </div>
                    )}
                    {applicationErrors.categoryId && (
                      <span className={styles.errorMsg}>
                        {applicationErrors.categoryId}
                      </span>
                    )}
                  </div>

                  <div className={styles.inlineActions}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => setIsSuggestionFormOpen((current) => !current)}
                    >
                      {isSuggestionFormOpen
                        ? "Tutup Form Usulan Kategori"
                        : "Kategori belum ada? Usulkan kategori baru"}
                    </button>
                  </div>

                  {submittedSuggestion && (
                    <div className={styles.suggestionSuccess}>
                      <h3>Usulan kategori tersimpan</h3>
                      <p>
                        ID usulan {submittedSuggestion.id}. Platform akan review
                        maksimal {categoryPolicy.reviewSlaLabel}.
                      </p>
                    </div>
                  )}

                  {isSuggestionFormOpen && (
                    <div className={styles.suggestionBox}>
                      <h3>Form Usulan Kategori Baru</h3>
                      <p>
                        Gunakan form ini hanya bila daftar kategori global belum
                        mencakup use case merchant Anda.
                      </p>

                      <div className={styles.field}>
                        <label>Nama Kategori Usulan *</label>
                        <input
                          type="text"
                          value={categorySuggestionForm.suggestedCategoryName}
                          onChange={(event) =>
                            updateCategorySuggestionForm(
                              "suggestedCategoryName",
                              event.target.value,
                            )
                          }
                          placeholder="Contoh: Persewaan Alat Panen"
                          className={
                            suggestionErrors.suggestedCategoryName
                              ? styles.error
                              : ""
                          }
                        />
                        {suggestionErrors.suggestedCategoryName && (
                          <span className={styles.errorMsg}>
                            {suggestionErrors.suggestedCategoryName}
                          </span>
                        )}
                      </div>

                      <div className={styles.field}>
                        <label>Use Case Usaha *</label>
                        <textarea
                          value={categorySuggestionForm.businessUseCase}
                          onChange={(event) =>
                            updateCategorySuggestionForm(
                              "businessUseCase",
                              event.target.value,
                            )
                          }
                          placeholder="Jelaskan jenis usaha, transaksi, dan alasan kategori ini diperlukan."
                          className={
                            suggestionErrors.businessUseCase ? styles.error : ""
                          }
                        />
                        {suggestionErrors.businessUseCase && (
                          <span className={styles.errorMsg}>
                            {suggestionErrors.businessUseCase}
                          </span>
                        )}
                      </div>

                      <div className={styles.field}>
                        <label>Kategori Terdekat Saat Ini</label>
                        <select
                          value={categorySuggestionForm.nearestCategoryId}
                          onChange={(event) =>
                            updateCategorySuggestionForm(
                              "nearestCategoryId",
                              event.target.value,
                            )
                          }
                        >
                          <option value="">Belum ada yang dekat</option>
                          {availableCategories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className={styles.fieldRow}>
                        <div className={styles.field}>
                          <label>Nama Pengusul *</label>
                          <input
                            type="text"
                            value={categorySuggestionForm.requesterName}
                            onChange={(event) =>
                              updateCategorySuggestionForm(
                                "requesterName",
                                event.target.value,
                              )
                            }
                            placeholder="Nama PIC usaha"
                            className={
                              suggestionErrors.requesterName ? styles.error : ""
                            }
                          />
                          {suggestionErrors.requesterName && (
                            <span className={styles.errorMsg}>
                              {suggestionErrors.requesterName}
                            </span>
                          )}
                        </div>

                        <div className={styles.field}>
                          <label>Email Pengusul *</label>
                          <input
                            type="email"
                            value={categorySuggestionForm.requesterEmail}
                            onChange={(event) =>
                              updateCategorySuggestionForm(
                                "requesterEmail",
                                event.target.value,
                              )
                            }
                            placeholder="merchant@email.com"
                            className={
                              suggestionErrors.requesterEmail ? styles.error : ""
                            }
                          />
                          {suggestionErrors.requesterEmail && (
                            <span className={styles.errorMsg}>
                              {suggestionErrors.requesterEmail}
                            </span>
                          )}
                        </div>
                      </div>

                      {suggestionError && (
                        <div className={styles.errorCard}>
                          <p>{suggestionError}</p>
                        </div>
                      )}

                      <div className={styles.inlineActions}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => {
                            void handleCategorySuggestionSubmit();
                          }}
                          disabled={submittingSuggestion}
                        >
                          {submittingSuggestion
                            ? "Mengirim usulan..."
                            : "Kirim usulan kategori"}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className={styles.fieldRow}>
                    <div className={styles.field}>
                      <label>Kecamatan *</label>
                      <input
                        type="text"
                        value={applicationForm.districtName}
                        onChange={(event) =>
                          updateApplicationForm("districtName", event.target.value)
                        }
                        className={applicationErrors.districtName ? styles.error : ""}
                        readOnly
                      />
                      {applicationErrors.districtName && (
                        <span className={styles.errorMsg}>
                          {applicationErrors.districtName}
                        </span>
                      )}
                    </div>

                    <div className={styles.field}>
                      <label>Desa / Kelurahan *</label>
                      <input
                        type="text"
                        value={applicationForm.villageName}
                        onChange={(event) =>
                          updateApplicationForm("villageName", event.target.value)
                        }
                        placeholder="Contoh: Desa Sukamakmur"
                        className={applicationErrors.villageName ? styles.error : ""}
                      />
                      {applicationErrors.villageName && (
                        <span className={styles.errorMsg}>
                          {applicationErrors.villageName}
                        </span>
                      )}
                    </div>
                  </div>

                  <button type="submit" className={styles.nextBtn}>
                    Lanjut ke Kontak →
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className={styles.formSection}>
                  <h2>Kontak Merchant</h2>

                  <div className={styles.notice}>
                    <strong>Ringkasan kategori terpilih</strong>
                    <p>
                      {selectedCategory?.name ?? "Belum memilih kategori"}.
                      Pastikan kategori ini yang paling dekat dengan usaha Anda.
                    </p>
                  </div>

                  <div className={styles.field}>
                    <label>No. HP *</label>
                    <input
                      type="tel"
                      value={applicationForm.phoneNumber}
                      onChange={(event) =>
                        updateApplicationForm("phoneNumber", event.target.value)
                      }
                      placeholder="+628123456789"
                      className={applicationErrors.phoneNumber ? styles.error : ""}
                    />
                    {applicationErrors.phoneNumber && (
                      <span className={styles.errorMsg}>
                        {applicationErrors.phoneNumber}
                      </span>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label>Email *</label>
                    <input
                      type="email"
                      value={applicationForm.emailAddress}
                      onChange={(event) =>
                        updateApplicationForm("emailAddress", event.target.value)
                      }
                      placeholder="merchant@email.com"
                      className={applicationErrors.emailAddress ? styles.error : ""}
                    />
                    {applicationErrors.emailAddress && (
                      <span className={styles.errorMsg}>
                        {applicationErrors.emailAddress}
                      </span>
                    )}
                  </div>

                  <div className={styles.agreement}>
                    <label>
                      <input type="checkbox" required />
                      <span>
                        Saya setuju bahwa pengajuan merchant harus mengikuti
                        katalog kategori global dan review Merchant Operations.
                      </span>
                    </label>
                  </div>

                  {requestError && (
                    <div className={styles.errorCard}>
                      <p>{requestError}</p>
                    </div>
                  )}

                  <div className={styles.btnGroup}>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className={styles.backBtn}
                    >
                      ← Kembali
                    </button>
                    <button
                      type="submit"
                      className={styles.submitBtn}
                      disabled={submittingApplication}
                    >
                      {submittingApplication
                        ? "Mengirim pengajuan..."
                        : "Kirim Pengajuan Merchant"}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <div className={styles.benefits}>
              <h3>Boundary & Naming Convention</h3>
              <div className={styles.benefitList}>
                <div className={styles.benefit}>
                  <span>📦</span>
                  <div>
                    <h4>Capability Package</h4>
                    <p>`@repo/merchant-ops-contract` memegang contract onboarding merchant lintas BFF dan service.</p>
                  </div>
                </div>
                <div className={styles.benefit}>
                  <span>🧭</span>
                  <div>
                    <h4>Feature Slice</h4>
                    <p>`merchant-onboarding` menjadi owner UI dan interaction untuk flow ini.</p>
                  </div>
                </div>
                <div className={styles.benefit}>
                  <span>🪶</span>
                  <div>
                    <h4>Thin BFF</h4>
                    <p>Route API `merchant-applications` dan `merchant-category-suggestions` tetap tipis.</p>
                  </div>
                </div>
                <div className={styles.benefit}>
                  <span>⏱️</span>
                  <div>
                    <h4>Review SLA</h4>
                    <p>Usulan kategori baru punya SLA review {categoryPolicy.reviewSlaLabel}.</p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
