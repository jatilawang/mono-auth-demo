"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useProtectedSession } from "@/features/auth/hooks/use-session";
import { formatCurrency } from "@/features/experience-ui/lib/utils";

import styles from "./page.module.css";

type DashboardPayload = {
  isMerchantOpsReviewer: boolean;
  ownedStore: {
    merchant: {
      id: string;
      name: string;
      slug: string;
    };
    products: Array<{
      id: string;
    }>;
  } | null;
  recentOrders: Array<{
    id: string;
    placedAtUnix: number;
    status: string;
    total: number;
  }>;
  session: {
    expiresAt: number;
    user: {
      email?: string;
      emailVerified?: boolean;
      name?: string;
      preferredUsername?: string;
      roles: string[];
      sub: string;
    };
  };
};

const formatDateTime = (unixSeconds: number) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(unixSeconds * 1000);

export default function DashboardPage() {
  const { loading, session } = useProtectedSession();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }

    let active = true;

    const loadDashboard = async () => {
      try {
        const response = await fetch("/api/dashboard", {
          cache: "no-store",
        });
        const payload = (await response.json()) as Partial<DashboardPayload> & {
          message?: string;
        };

        if (
          !response.ok ||
          !payload.session ||
          !Array.isArray(payload.recentOrders)
        ) {
          throw new Error(payload.message ?? "Gagal memuat dashboard buyer.");
        }

        if (!active) {
          return;
        }

        setData(payload as DashboardPayload);
      } catch (caughtError) {
        if (!active) {
          return;
        }

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Gagal memuat dashboard buyer.",
        );
      }
    };

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [session]);

  if (loading || !session) {
    return null;
  }

  if (!data) {
    return (
      <div className={styles.page}>
        <div className={styles.shell}>
          <section className={styles.tokenInfo}>
            <h2>{error ? "Dashboard gagal dimuat" : "Memuat dashboard"}</h2>
            <p>
              {error ||
                "Ringkasan buyer, order, dan session sedang dimuat dari API web."}
            </p>
          </section>
        </div>
      </div>
    );
  }

  const customerName =
    data.session.user.name ??
    data.session.user.preferredUsername ??
    "Buyer Mono";
  const totalSpend = data.recentOrders.reduce((sum, order) => sum + order.total, 0);
  const ownedStore = data.ownedStore?.merchant ?? null;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <section className={styles.topbar}>
          <div>
            <p>Authenticated buyer workspace</p>
            <h1>{customerName}</h1>
          </div>
          <div className={styles.actions}>
            <Link href="/checkout" className={styles.secondary}>
              Checkout
            </Link>
            <a href="/api/auth/logout" className={styles.primary}>
              Logout
            </a>
          </div>
        </section>

        <section className={styles.profile}>
          <h2>Ringkasan session dan buyer state</h2>
          <div className={styles.grid}>
            <div className={styles.field}>
              <p>Nama</p>
              <strong>{data.session.user.name ?? "-"}</strong>
            </div>
            <div className={styles.field}>
              <p>Username</p>
              <strong>{data.session.user.preferredUsername ?? "-"}</strong>
            </div>
            <div className={styles.field}>
              <p>Email</p>
              <strong>{data.session.user.email ?? "-"}</strong>
            </div>
            <div className={styles.field}>
              <p>Email verified</p>
              <strong>{data.session.user.emailVerified ? "Ya" : "Belum"}</strong>
            </div>
            <div className={styles.field}>
              <p>User ID</p>
              <strong>{data.session.user.sub}</strong>
            </div>
            <div className={styles.field}>
              <p>Roles</p>
              <strong>
                {data.session.user.roles.length > 0
                  ? data.session.user.roles.join(", ")
                  : "-"}
              </strong>
            </div>
            <div className={styles.field}>
              <p>Expired at</p>
              <strong>{formatDateTime(data.session.expiresAt)}</strong>
            </div>
            <div className={styles.field}>
              <p>Total order</p>
              <strong>{data.recentOrders.length} transaksi tersimpan</strong>
            </div>
            <div className={styles.field}>
              <p>Total spend</p>
              <strong>{formatCurrency(totalSpend)}</strong>
            </div>
          </div>
        </section>

        <section className={styles.quickActions}>
          <h2>Next action</h2>
          <div className={styles.actionGrid}>
            <Link href="/" className={styles.actionCard}>
              <strong>Buka katalog</strong>
              <span>Pilih produk lalu lanjut ke keranjang.</span>
            </Link>
            <Link href="/cart" className={styles.actionCard}>
              <strong>Lihat keranjang</strong>
              <span>Review item yang akan dibayar.</span>
            </Link>
            <Link href="/checkout" className={styles.actionCard}>
              <strong>Masuk checkout</strong>
              <span>Route ini tetap protected oleh session app.</span>
            </Link>
            <Link href="/buka-toko" className={styles.actionCard}>
              <strong>{ownedStore ? "Kelola toko saya" : "Buka toko warga"}</strong>
              <span>
                {ownedStore
                  ? "Tambah produk baru hanya untuk toko milik akun ini."
                  : "Setelah login, warga bisa membuka satu toko dan mulai jualan."}
              </span>
            </Link>
            {data.isMerchantOpsReviewer ? (
              <Link href="/dashboard/merchant-ops" className={styles.actionCard}>
                <strong>Merchant Operations</strong>
                <span>Review pengajuan merchant dan usulan kategori dari UI internal.</span>
              </Link>
            ) : null}
          </div>
        </section>

        <section className={styles.tokenInfo}>
          <div className={styles.sectionHeader}>
            <h2>Order terbaru</h2>
            <Link href="/">Belanja lagi</Link>
          </div>

          {data.recentOrders.length > 0 ? (
            <div className={styles.orderList}>
              {data.recentOrders.map((order) => (
                <article key={order.id} className={styles.orderCard}>
                  <div>
                    <p className={styles.orderLabel}>Order ID</p>
                    <strong>{order.id}</strong>
                  </div>
                  <div>
                    <p className={styles.orderLabel}>Dibuat</p>
                    <strong>{formatDateTime(order.placedAtUnix)}</strong>
                  </div>
                  <div>
                    <p className={styles.orderLabel}>Status</p>
                    <span className={styles.status}>{order.status}</span>
                  </div>
                  <div>
                    <p className={styles.orderLabel}>Total</p>
                    <strong>{formatCurrency(order.total)}</strong>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.emptyOrders}>
              <p>Belum ada order tersimpan untuk akun ini.</p>
              <Link href="/" className={styles.secondary}>
                Mulai dari landing
              </Link>
            </div>
          )}
        </section>

        <section className={styles.tokenInfo}>
          <h2>Yang terjadi di balik layar</h2>
          <ul>
            <li>Login dan register diarahkan ke Keycloak dari API web.</li>
            <li>Authorization code ditukar di server menggunakan client secret dan PKCE.</li>
            <li>Browser hanya menyimpan opaque session cookie `httpOnly`, bukan bearer token.</li>
            <li>Checkout memvalidasi session lagi dan menyimpan order di server-side store.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
