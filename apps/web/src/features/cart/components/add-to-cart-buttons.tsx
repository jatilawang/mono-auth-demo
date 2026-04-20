"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Product } from "@/features/catalog/data/catalog-fixtures";
import { useCart } from "@/features/cart/store/cart-store";

import styles from "./add-to-cart-buttons.module.css";

interface AddToCartProps {
  product: Product;
}

export function AddToCartButtons({ product }: AddToCartProps) {
  const { addToCart } = useCart();
  const router = useRouter();
  const [added, setAdded] = useState(false);

  const handleAddToCart = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    addToCart(product, 1);
    router.push("/checkout");
  };

  return (
    <div className={styles.actions}>
      <button
        onClick={handleAddToCart}
        className={`${styles.addToCart} ${added ? styles.added : ""}`}
      >
        {added ? "✓ Ditambahkan!" : "Tambah ke Keranjang"}
      </button>
      <button onClick={handleBuyNow} className={styles.buyNow}>
        Beli Sekarang
      </button>
    </div>
  );
}
