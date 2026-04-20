import Link from "next/link";
import type { Product } from "@/features/catalog/data/catalog-fixtures";
import styles from "./product-card.module.css";

interface ProductCardProps {
  product: Product;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

export function ProductCard({ product }: ProductCardProps) {
  const discount = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100,
      )
    : 0;

  return (
    <Link href={`/product/${product.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <img src={product.image} alt={product.name} className={styles.image} />
        {discount > 0 && (
          <span className={styles.discount}>
            Potongan {discount}%
          </span>
        )}
      </div>
      <div className={styles.content}>
        <h3 className={styles.name}>{product.name}</h3>
        <div className={styles.price}>
          <span className={styles.currentPrice}>
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className={styles.originalPrice}>
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
        <div className={styles.rating}>
          <span className={styles.starFilled}>★</span>
          <span>{product.rating}</span>
          <span>({product.sold} terjual)</span>
        </div>
        <div className={styles.merchant}>
          <div className={styles.merchantIcon}>{product.merchant.name.charAt(0)}</div>
          <span>{product.merchant.name}</span>
        </div>
        <div className={styles.location}>
          <span>📍 {product.merchant.location}</span>
        </div>
      </div>
    </Link>
  );
}
