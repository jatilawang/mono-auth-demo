"use client";

import Link from "next/link";

import { createSeedIllustrationDataUrl } from "@/features/catalog/lib/seed-assets";
import { ProductCard } from "@/features/catalog/components/product-card";
import { useStorefrontData } from "@/features/catalog/hooks/use-storefront-data";
import { Header } from "@/features/storefront/components/header";

import styles from "./home-page.module.css";

const heroImages = [
  createSeedIllustrationDataUrl({
    accent: "#15803d",
    badge: "Pasar Warga",
    emoji: "🛒",
    title: "Belanja kebutuhan harian tanpa asset eksternal",
  }),
  createSeedIllustrationDataUrl({
    accent: "#7c3aed",
    badge: "Produk Segar",
    emoji: "🥛",
    title: "Peternakan, pangan, dan olahan warga kecamatan",
  }),
  createSeedIllustrationDataUrl({
    accent: "#0f766e",
    badge: "UMKM Lokal",
    emoji: "🏪",
    title: "Katalog lokal yang siap jalan offline",
  }),
];

const promoItems = [
  {
    icon: "🚚",
    title: "Gratis Ongkir",
    desc: "Khusus wilayah kecamatan",
    color: "#e8f5e9",
  },
  {
    icon: "💰",
    title: "Bayar di Tempat",
    desc: "Bisa COD semua produk",
    color: "#fff3e0",
  },
  {
    icon: "✅",
    title: "Produk Segar",
    desc: "Langsung dari petani lokal",
    color: "#e3f2fd",
  },
];

export default function HomePage() {
  const storefront = useStorefrontData();
  const popularProducts = storefront.ready ? storefront.products.slice(0, 8) : [];

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        {!storefront.ready ? (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>
                <h2>
                  {storefront.error ? "Katalog gagal dimuat" : "Memuat katalog"}
                </h2>
              </div>
            </div>
            <p>
              {storefront.error ||
                "DesaDigital sedang mengambil data produk dan usaha lokal."}
            </p>
          </section>
        ) : (
          <>
        <section className={styles.flashSaleBanner}>
          <div className={styles.flashSaleContent}>
            <div className={styles.flashSaleLogo}>
              <span>⚡</span>
              <span>PROMO WARGA HARI INI</span>
            </div>
            <div style={{ fontSize: '14px', fontWeight: 'bold' }}>
              Berakhir dalam 02 : 45 : 30
            </div>
          </div>
        </section>

        <section className={styles.hero}>
          <div className={styles.heroMain}>
            <div className={styles.heroCarousel}>
              {heroImages.map((src, idx) => (
                <div
                  key={idx}
                  className={`${styles.heroSlide} ${idx === 0 ? styles.active : ""}`}
                >
                  <img src={src} alt={`Promo ${idx + 1}`} />
                </div>
              ))}
            </div>
          </div>
          <div className={styles.heroPromo}>
            {promoItems.map((item, idx) => (
              <div key={idx} className={styles.promoCard}>
                <div className={styles.promoIcon}>{item.icon}</div>
                <div className={styles.promoInfo}>
                  <h4>{item.title}</h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>
              <h2>Kategori Pilihan</h2>
            </div>
            <Link href="/categories" className={styles.sectionLink}>
              Lihat Semua
            </Link>
          </div>
          <div className={styles.categoryGrid}>
            {storefront.categories.slice(0, 8).map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className={styles.categoryCard}
              >
                <div className={styles.categoryIcon}>{category.icon}</div>
                <span>{category.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>
              <h2>Produk Terlaris</h2>
            </div>
            <Link href="/search?sort=popular" className={styles.sectionLink}>
              Lihat Semua
            </Link>
          </div>
          <div className={styles.carouselTrack}>
            {popularProducts.map((product) => (
              <div key={product.id} className={styles.productCardWrapper}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>
              <h2>Toko Warung Terdekat</h2>
            </div>
            <Link href="/merchants" className={styles.sectionLink}>
              Lihat Semua
            </Link>
          </div>
          <div className={styles.merchantGrid}>
            {storefront.merchants.map((merchant) => (
              <Link
                key={merchant.id}
                href={`/merchant/${merchant.slug}`}
                className={styles.merchantCard}
              >
                <img
                  src={merchant.logo}
                  alt={merchant.name}
                  className={styles.merchantLogo}
                />
                <div className={styles.merchantInfo}>
                  <h3>{merchant.name}</h3>
                  <p style={{ fontSize: '11px', color: '#666' }}>{merchant.location}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
          </>
        )}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <div className={styles.footerGrid}>
            <div className={styles.footerCol}>
              <h3 style={{ color: 'var(--primary)', marginBottom: '16px' }}>DesaDigital</h3>
              <p style={{ fontSize: '13px', color: '#666', lineHeight: '1.6' }}>
                Pasar digital kebanggaan warga kecamatan. Belanja mudah, hemat, dan mendukung tetangga sendiri.
              </p>
            </div>
            <div className={styles.footerCol}>
              <h4>Belanja</h4>
              <ul>
                <li><Link href="/categories">Semua Kategori</Link></li>
                <li><Link href="/deals">Promo Hari Ini</Link></li>
                <li><Link href="/new">Produk Baru</Link></li>
              </ul>
            </div>
            <div className={styles.footerCol}>
              <h4>Bantuan</h4>
              <ul>
                <li><Link href="/help">Cara Belanja</Link></li>
                <li><Link href="/contact">Hubungi Kami</Link></li>
                <li><Link href="/faq">Tanya Jawab</Link></li>
              </ul>
            </div>
            <div className={styles.footerCol}>
              <h4>Akun</h4>
              <ul>
                <li><Link href="/login">Masuk</Link></li>
                <li><Link href="/register">Daftar Warga</Link></li>
              </ul>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <p>© 2026 DesaDigital Kecamatan. Semua Hak Dilindungi.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
