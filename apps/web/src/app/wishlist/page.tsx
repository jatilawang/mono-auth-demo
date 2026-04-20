"use client";

import { Header } from "@/features/storefront/components/header";
import { products } from "@/features/catalog/data/catalog-fixtures";
import Link from "next/link";
import { useState } from "react";
import styles from "./page.module.css";

const initialWishlist = ["1", "4", "8", "12"];

function formatPrice(price: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState<string[]>(initialWishlist);

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const removeFromWishlist = (productId: string) => {
    setWishlist((prev) => prev.filter((id) => id !== productId));
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <h1 className={styles.title}>Wishlist</h1>

        <div className={styles.content}>
          {wishlistProducts.length > 0 ? (
            <div className={styles.grid}>
              {wishlistProducts.map((product) => (
                <div key={product.id} className={styles.item}>
                  <Link
                    href={`/product/${product.slug}`}
                    className={styles.imageLink}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className={styles.image}
                    />
                  </Link>
                  <div className={styles.info}>
                    <Link
                      href={`/product/${product.slug}`}
                      className={styles.name}
                    >
                      {product.name}
                    </Link>
                    <div className={styles.price}>
                      {formatPrice(product.price)}
                    </div>
                    <div className={styles.merchant}>
                      {product.merchant.name}
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromWishlist(product.id)}
                    className={styles.removeBtn}
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p>Wishlist kamu kosong</p>
              <Link href="/" className={styles.shopLink}>
                Belanja Sekarang
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
