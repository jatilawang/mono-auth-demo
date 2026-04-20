"use client";

import { Header } from "@/features/storefront/components/header";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata = {
  title: "Usaha Lokal - TokopediaLite",
};

export default function MerchantsPage() {
  const storefront = useStorefrontData();

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span>›</span>
          <span>Usaha Lokal</span>
        </div>

        <h1 className={styles.title}>Pelaku Usaha Lokal</h1>
        <p className={styles.subtitle}>
          Temukan pelaku ekonomi daerah dari koperasi, UMKM, hingga layanan warga
        </p>

        <div className={styles.tabs}>
          <button className={`${styles.tab} ${styles.active}`}>Semua Usaha</button>
          <button className={styles.tab}>Paling Aktif</button>
          <button className={styles.tab}>Pertanian</button>
          <button className={styles.tab}>UMKM</button>
          <button className={styles.tab}>Layanan Warga</button>
        </div>

        {storefront.ready ? (
          <div className={styles.grid}>
            {storefront.merchants.map((merchant) => (
              <Link
                key={merchant.id}
                href={`/merchant/${merchant.slug}`}
                className={styles.card}
              >
                <div className={styles.cardHeader}>
                  <img src={merchant.logo} alt={merchant.name} />
                  <div className={styles.cardActions}>
                    <button className={styles.followBtn}>Follow</button>
                  </div>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.info}>
                    <h2>{merchant.name}</h2>
                    <span className={styles.officialBadge}>
                      <svg viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                      </svg>
                      Usaha Lokal
                    </span>
                  </div>
                  <p className={styles.description}>{merchant.description}</p>
                  <div className={styles.stats}>
                    <span className={styles.statItem}>
                      <strong className={styles.rating}>
                        ⭐ {merchant.rating}
                      </strong>
                      Rating
                    </span>
                    <span className={styles.statItem}>
                      <strong>{merchant.productCount}</strong> Produk
                    </span>
                    <span className={styles.statItem}>
                      <strong>{merchant.location}</strong> Lokasi
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p>{storefront.error || "Daftar usaha lokal sedang dimuat."}</p>
        )}
      </main>
    </div>
  );
}
