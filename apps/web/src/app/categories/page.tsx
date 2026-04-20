"use client";

import { Header } from "@/features/storefront/components/header";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata = {
  title: "Kategori - TokopediaLite",
};

const promoItems = [
  { icon: "🌾", title: "Pertanian", desc: "Musim tanam aktif" },
  { icon: "🐟", title: "Perikanan", desc: "Pasokan harian" },
  { icon: "🧵", title: "Kerajinan", desc: "Produk UMKM" },
  { icon: "🤝", title: "Koperasi", desc: "Layanan warga" },
];

export default function CategoriesPage() {
  const storefront = useStorefrontData();

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span>›</span>
          <span>Kategori</span>
        </div>

        <h1 className={styles.title}>Kategori</h1>
        <p className={styles.subtitle}>
          Temukan kategori usaha dan komoditas yang mendukung ekonomi daerah
        </p>

        <div className={styles.promoSection}>
          <h3> Sorotan Kategori Daerah </h3>
          <div className={styles.promoGrid}>
            {promoItems.map((item, idx) => (
              <div key={idx} className={styles.promoCard}>
                <span className={styles.promoIcon}>{item.icon}</span>
                <div className={styles.promoText}>
                  <h4>{item.title}</h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {storefront.ready ? (
          <div className={styles.grid}>
            {storefront.categories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className={styles.card}
              >
                <div className={styles.imageWrapper}>
                  <img src={cat.image} alt={cat.name} className={styles.image} />
                  <div className={styles.icon}>{cat.icon}</div>
                  {idx < 3 && (
                    <span className={styles.popularBadge}>Populer</span>
                  )}
                </div>
                <div className={styles.info}>
                  <h2>{cat.name}</h2>
                  <span className={styles.arrow}>›</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className={styles.promoSection}>
            <p>
              {storefront.error ||
                "Kategori sedang dimuat dari katalog DesaDigital."}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
