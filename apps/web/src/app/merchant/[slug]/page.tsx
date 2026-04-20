"use client";

import { ProductCard } from "@/features/catalog/components/product-card";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import { Header } from "@/features/storefront/components/header";
import Link from "next/link";
import { useParams } from "react-router-dom";
import styles from "./page.module.css";

export default function MerchantPage() {
  const { slug } = useParams<{ slug: string }>();
  const storefront = useStorefrontData();

  if (!storefront.ready) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <p>{storefront.error || "Halaman toko sedang dimuat."}</p>
        </main>
      </div>
    );
  }

  const merchant = storefront.merchants.find((candidate) => candidate.slug === slug);

  if (!merchant) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.empty}>
            <p>Toko tidak ditemukan.</p>
            <Link href="/merchants">Lihat usaha lokal lain</Link>
          </div>
        </main>
      </div>
    );
  }

  const merchantProducts = storefront.products.filter(
    (product) => product.merchant.id === merchant.id,
  );

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span>›</span>
          <Link href="/merchants">Toko</Link>
          <span>›</span>
          <span>{merchant.name}</span>
        </div>

        <section className={styles.storeHeader}>
          <div className={styles.storeInfo}>
            <img
              src={merchant.logo}
              alt={merchant.name}
              className={styles.logo}
            />
            <div>
              <h1>{merchant.name}</h1>
              <p className={styles.description}>{merchant.description}</p>
              <div className={styles.stats}>
                <span className={styles.rating}>⭐ {merchant.rating}</span>
                <span>{merchant.productCount} produk</span>
                <span>{merchant.location}</span>
                <span>Bergabung {merchant.joinedDate}</span>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.products}>
          <div className={styles.sectionHeader}>
            <h2>Produk dan Layanan</h2>
          </div>

          {merchantProducts.length > 0 ? (
            <div className={styles.productGrid}>
              {merchantProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p>Usaha ini belum memiliki produk</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
