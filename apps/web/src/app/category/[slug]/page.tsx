"use client";

import { ProductCard } from "@/features/catalog/components/product-card";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import { Header } from "@/features/storefront/components/header";
import Link from "next/link";
import { useParams } from "react-router-dom";
import styles from "./page.module.css";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const storefront = useStorefrontData();

  if (!storefront.ready) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <p>{storefront.error || "Kategori sedang dimuat."}</p>
        </main>
      </div>
    );
  }

  const category = storefront.categories.find((candidate) => candidate.slug === slug);

  if (!category) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.empty}>
            <p>Kategori tidak ditemukan.</p>
            <Link href="/categories" className={styles.backLink}>
              Lihat kategori lain
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const categoryProducts = storefront.products.filter(
    (product) => product.categoryId === category.id,
  );

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span>›</span>
          <span>{category.name}</span>
        </div>

        <section className={styles.categoryHero}>
          <div className={styles.categoryInfo}>
            <span className={styles.categoryIcon}>{category.icon}</span>
            <div>
              <h1>{category.name}</h1>
              <p>{categoryProducts.length} produk tersedia</p>
            </div>
          </div>
          <img
            src={category.image}
            alt={category.name}
            className={styles.categoryImage}
          />
        </section>

        <section className={styles.products}>
          <div className={styles.sectionHeader}>
            <h2>Produk {category.name}</h2>
          </div>

          {categoryProducts.length > 0 ? (
            <div className={styles.productGrid}>
              {categoryProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p>Belum ada produk dalam kategori ini</p>
              <Link href="/categories" className={styles.backLink}>
                Lihat kategori lain
              </Link>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
