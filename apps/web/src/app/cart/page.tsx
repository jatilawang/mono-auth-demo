"use client";

import Link from "next/link";

import { useCart } from "@/features/cart/store/cart-store";
import { Header } from "@/features/storefront/components/header";

import styles from "./page.module.css";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

export default function CartPage() {
  const {
    hasHydrated,
    items,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
  } = useCart();
  const shipping = items.length > 0 ? 15000 : 0;

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.breadcrumb}>
          <Link href="/">Beranda</Link>
          <span>›</span>
          <span>Keranjang</span>
        </div>

        <h1 className={styles.title}>Keranjang Belanja</h1>

        <div className={styles.cartContent}>
          <div className={styles.cartMain}>
            {hasHydrated && items.length > 0 && (
              <div className={styles.cartHeader}>
                <div className={styles.selectAll}>
                  <input type="checkbox" id="selectAll" />
                  <span>Pilih Semua ({totalItems} produk)</span>
                </div>
                <div className={styles.cartActions}>
                  <button className={styles.cartActionBtn}>
                    Hapus yang dipilih
                  </button>
                  <button className={styles.cartActionBtn}>
                    Simpan ke wishlist
                  </button>
                </div>
              </div>
            )}

            <div className={styles.itemsCard}>
              {!hasHydrated ? (
                <div className={styles.empty}>
                  <div className={styles.emptyIcon}>⏳</div>
                  <h2>Memuat keranjang...</h2>
                  <p>Data keranjang sedang disinkronkan dari perangkat ini.</p>
                </div>
              ) : items.length > 0 ? (
                items.map((item) => {
                  return (
                    <div key={item.product.id} className={styles.item}>
                      <input
                        type="checkbox"
                        className={styles.itemCheckbox}
                        defaultChecked
                      />
                      <Link
                        href={`/product/${item.product.slug}`}
                        className={styles.itemImage}
                      >
                        <img src={item.product.image} alt={item.product.name} />
                      </Link>
                      <div className={styles.itemInfo}>
                        <Link
                          href={`/product/${item.product.slug}`}
                          className={styles.itemName}
                        >
                          {item.product.name}
                        </Link>
                        <p className={styles.itemVariant}>Varian: Default</p>
                        <div className={styles.itemPriceRow}>
                          <span className={styles.itemPrice}>
                            {formatPrice(item.product.price)}
                          </span>
                          {item.product.originalPrice && (
                            <span className={styles.itemOriginalPrice}>
                              {formatPrice(item.product.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className={styles.itemActions}>
                        <div className={styles.quantity}>
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity - 1)
                            }
                            className={styles.quantityBtn}
                            disabled={item.quantity <= 1}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity + 1)
                            }
                            className={styles.quantityBtn}
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className={styles.removeBtn}
                        >
                          🗑️ Hapus
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className={styles.empty}>
                  <div className={styles.emptyIcon}>🛒</div>
                  <h2>Keranjang belanja masih kosong</h2>
                  <p>
                    Yuk, isi keranjang kamu dengan barang-barang segar dari
                    warung dan petani DesaDigital!
                  </p>
                  <Link href="/" className={styles.shopLink}>
                    Mulai Belanja Sekarang
                  </Link>
                </div>
              )}
            </div>
          </div>

          {hasHydrated && items.length > 0 && (
            <div className={styles.summaryCard}>
              <h2 className={styles.summaryTitle}>Total Belanja</h2>

              <div className={styles.deliveryOptions}>
                <div className={styles.deliveryHeader}>
                  <span className={styles.deliveryIcon}>🚚</span>
                  <span className={styles.deliveryLabel}>
                    Pilihan Pengiriman
                  </span>
                </div>
                <div className={`${styles.deliveryOption} ${styles.selected}`}>
                  <input type="radio" name="delivery" defaultChecked />
                  <div className={styles.deliveryInfo}>
                    <span className={styles.deliveryName}>Kurir Kecamatan (COD)</span>
                    <span className={styles.deliveryTime}>
                      Estimasi hari ini sampai
                    </span>
                  </div>
                  <span className={styles.deliveryPrice}>
                    {formatPrice(5000)}
                  </span>
                </div>
                <div className={styles.deliveryOption}>
                  <input type="radio" name="delivery" />
                  <div className={styles.deliveryInfo}>
                    <span className={styles.deliveryName}>Ambil Sendiri</span>
                    <span className={styles.deliveryTime}>
                      Langsung ke lokasi
                    </span>
                  </div>
                  <span className={styles.deliveryPrice}>
                    Gratis
                  </span>
                </div>
              </div>

              <div className={styles.summaryRow}>
                <span>Harga Barang ({totalItems} produk)</span>
                <span>{formatPrice(totalPrice)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Ongkos Kirim</span>
                <span>{formatPrice(shipping)}</span>
              </div>

              <div className={styles.summaryTotal}>
                <span>Total Bayar</span>
                <span>{formatPrice(totalPrice + 5000)}</span>
              </div>

              <Link href="/checkout" className={styles.checkoutBtn}>
                Lanjut ke Pembayaran ({totalItems})
              </Link>

              <div className={styles.paymentMethods}>
                <p className={styles.paymentLabel}>
                  Metode Pembayaran
                </p>
                <div className={styles.paymentIcons}>
                  <span className={styles.paymentIcon}>💵 Bayar di Tempat (COD)</span>
                  <span className={styles.paymentIcon}>🏦 Transfer Bank</span>
                  <span className={styles.paymentIcon}>📱 Koperasi Desa</span>
                </div>
              </div>

              <div className={styles.protection}>
                <svg viewBox="0 0 24 24" fill="var(--primary)">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" />
                </svg>
                <span>Belanja aman dan terjamin di DesaDigital</span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
