"use client";

import { useEffect, useState } from "react";

import { useProtectedSession } from "@/features/auth/hooks/use-session";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import { Header } from "@/features/storefront/components/header";
import { StoreOwnerConsole } from "@/features/store-management/components/store-owner-console";

type MyStorePayload = {
  merchant: Parameters<typeof StoreOwnerConsole>[0]["initialMerchant"];
  products: Parameters<typeof StoreOwnerConsole>[0]["initialProducts"];
};

export default function BukaTokoPage() {
  const { loading, session } = useProtectedSession();
  const storefront = useStorefrontData();
  const [storeData, setStoreData] = useState<MyStorePayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }

    let active = true;

    const loadStore = async () => {
      try {
        const response = await fetch("/api/my-store", {
          cache: "no-store",
        });
        const payload = (await response.json()) as Partial<MyStorePayload> & {
          message?: string;
        };

        if (!response.ok) {
          throw new Error(payload.message ?? "Gagal memuat toko pemilik.");
        }

        if (!active) {
          return;
        }

        setStoreData({
          merchant: payload.merchant ?? null,
          products: payload.products ?? [],
        });
      } catch (caughtError) {
        if (!active) {
          return;
        }

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Gagal memuat toko pemilik.",
        );
      }
    };

    void loadStore();

    return () => {
      active = false;
    };
  }, [session]);

  if (loading || !session) {
    return null;
  }

  if (!storefront.ready || !storeData) {
    return (
      <div className="min-h-svh bg-[radial-gradient(circle_at_top,rgba(196,242,208,0.45),transparent_30%),linear-gradient(180deg,#f5f8f2_0%,#edf4ee_28%,#eef3f8_100%)]">
        <Header />
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:px-6 lg:px-8">
          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <h2 className="text-2xl font-semibold text-slate-900">
              {error || storefront.error ? "Halaman toko gagal dimuat" : "Memuat toko warga"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {error ||
                storefront.error ||
                "Kategori dan data toko pemilik sedang dimuat dari API web."}
            </p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-[radial-gradient(circle_at_top,rgba(196,242,208,0.45),transparent_30%),linear-gradient(180deg,#f5f8f2_0%,#edf4ee_28%,#eef3f8_100%)]">
      <Header />
      <StoreOwnerConsole
        categories={storefront.categories}
        initialMerchant={storeData.merchant}
        initialProducts={storeData.products}
        owner={{
          displayName:
            session.user.name ??
            session.user.preferredUsername ??
            session.user.email ??
            "Warga DesaDigital",
          email: session.user.email,
        }}
      />
    </div>
  );
}
