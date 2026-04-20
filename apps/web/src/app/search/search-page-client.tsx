"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { ProductCard } from "@/features/catalog/components/product-card";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import { Header } from "@/features/storefront/components/header";

import styles from "./page.module.css";

export function SearchPageClient() {
  const storefront = useStorefrontData();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 30000000]);
  const [sortBy, setSortBy] = useState<
    "relevan" | "termurah" | "termahal" | "terlaris"
  >("relevan");

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    if (!storefront.ready) {
      return [];
    }

    let result = [...storefront.products];

    if (query) {
      const normalizedQuery = query.toLowerCase();
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(normalizedQuery) ||
          product.category.toLowerCase().includes(normalizedQuery) ||
          product.merchant.name.toLowerCase().includes(normalizedQuery),
      );
    }

    result = result.filter(
      (product) =>
        product.price >= priceRange[0] && product.price <= priceRange[1],
    );

    switch (sortBy) {
      case "termurah":
        result.sort((left, right) => left.price - right.price);
        break;
      case "termahal":
        result.sort((left, right) => right.price - left.price);
        break;
      case "terlaris":
        result.sort((left, right) => right.sold - left.sold);
        break;
      default:
        break;
    }

    return result;
  }, [priceRange, query, sortBy, storefront]);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span>›</span>
          <span>Pencarian</span>
        </div>

        <div className={styles.searchHeader}>
          <div className={styles.searchInput}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              placeholder="Cari produk atau nama toko..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.content}>
          <aside className={styles.sidebar}>
            <div className={styles.filterSection}>
              <h3>Harga</h3>
              <div className={styles.priceInputs}>
                <input
                  type="number"
                  placeholder="Min"
                  value={priceRange[0] || ""}
                  onChange={(event) =>
                    setPriceRange([
                      Number(event.target.value) || 0,
                      priceRange[1],
                    ])
                  }
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={priceRange[1] === 30000000 ? "" : priceRange[1]}
                  onChange={(event) =>
                    setPriceRange([
                      priceRange[0],
                      Number(event.target.value) || 30000000,
                    ])
                  }
                />
              </div>
              <input
                type="range"
                min="0"
                max="30000000"
                step="500000"
                value={priceRange[1]}
                onChange={(event) =>
                  setPriceRange([priceRange[0], Number(event.target.value)])
                }
                className={styles.range}
              />
            </div>

            <div className={styles.filterSection}>
              <h3>Urutkan</h3>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
              >
                <option value="relevan">Paling Relevan</option>
                <option value="termurah">Termurah</option>
                <option value="termahal">Termahal</option>
                <option value="terlaris">Terlaris</option>
              </select>
            </div>
          </aside>

          <div className={styles.results}>
            <div className={styles.resultsHeader}>
              <span>{filteredProducts.length} produk ditemukan</span>
            </div>

            {!storefront.ready ? (
              <div className={styles.empty}>
                <p>{storefront.error || "Produk sedang dimuat"}</p>
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className={styles.productGrid}>
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className={styles.empty}>
                <p>Produk tidak ditemukan</p>
                <p className={styles.emptyHint}>Coba kata kunci lain</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
