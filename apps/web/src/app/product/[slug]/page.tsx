"use client";

import { AddToCartButtons } from "@/features/cart/components/add-to-cart-buttons";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import { Header } from "@/features/storefront/components/header";
import Link from "next/link";
import { useParams } from "react-router-dom";
import styles from "./page.module.css";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const storefront = useStorefrontData();

  if (!storefront.ready) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <p>{storefront.error || "Detail produk sedang dimuat."}</p>
        </main>
      </div>
    );
  }

  const product = storefront.products.find((candidate) => candidate.slug === slug);

  if (!product) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.description}>
            <h2>Produk tidak ditemukan</h2>
            <Link href="/" className={styles.buyNow}>
              Kembali ke katalog
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const discount = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100,
      )
    : 0;

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span> / </span>
          <span>{product.category}</span>
          <span> / </span>
          <span>{product.name}</span>
        </div>

        <div className={styles.productDetail}>
          <div className={styles.mainImageWrapper}>
            <img src={product.image} alt={product.name} className={styles.mainImage} />
          </div>

          <div className={styles.info}>
            <h1 className={styles.name}>{product.name}</h1>
            
            <div className={styles.ratingRow}>
              <span style={{ color: '#f59e0b' }}>★</span>
              <span><strong>{product.rating}</strong></span>
              <span style={{ color: '#999' }}>|</span>
              <span>{product.sold} Terjual</span>
            </div>

            <div className={styles.priceRow}>
              <span className={styles.price}>{formatPrice(product.price)}</span>
              {product.originalPrice && (
                <span className={styles.originalPrice}>{formatPrice(product.originalPrice)}</span>
              )}
              {discount > 0 && (
                <div style={{ color: '#ef4444', fontSize: '14px', fontWeight: 'bold', marginTop: '4px' }}>
                  Hemat {discount}% Hari Ini
                </div>
              )}
            </div>

            <div className={styles.merchantCard}>
              <div className={styles.merchantAvatar}>{product.merchant.name.charAt(0)}</div>
              <div>
                <div style={{ fontSize: '12px', color: '#666' }}>Penjual:</div>
                <div style={{ fontWeight: '700' }}>{product.merchant.name}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>📍 {product.merchant.location}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
              <span>Stok:</span>
              <span style={{ fontWeight: 'bold', color: product.stock > 10 ? 'var(--primary)' : '#ef4444' }}>
                {product.stock > 0 ? `${product.stock} barang tersedia` : "Stok Habis"}
              </span>
            </div>

          <div className={styles.actions}>
            <div className={styles.quantityControl}>
              <button className={styles.quantityBtn}>-</button>
                <span className={styles.quantityValue}>1</span>
                <button className={styles.quantityBtn}>+</button>
              </div>
              <AddToCartButtons product={product} />
            </div>

            <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '8px', fontSize: '13px', color: '#166534' }}>
              <strong>Layanan Warga:</strong> Pengiriman dilakukan oleh kurir lokal kecamatan atau bisa ambil sendiri di lokasi.
            </div>
          </div>
        </div>

        <div className={styles.description}>
          <h2>Deskripsi Produk</h2>
          <p style={{ whiteSpace: 'pre-line' }}>{product.description}</p>
          
          <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #eee' }}>
            <h2 style={{ fontSize: '16px' }}>Informasi Tambahan</h2>
            <ul style={{ paddingLeft: '20px', fontSize: '14px', color: '#666', marginTop: '8px' }}>
              <li>Kategori: {product.category}</li>
              <li>Lokasi: {product.merchant.location}</li>
              <li>Dukungan: Mendukung UMKM Lokal</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
