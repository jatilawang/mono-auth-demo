"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useNavigate } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { useCart } from "@/features/cart/store/cart-store";

import styles from "./header.module.css";

export function Header() {
  const { hasHydrated, totalItems } = useCart();
  const { loading, session } = useSession();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();

    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }

    navigate(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <header className={styles.header}>
      <div className={styles.topBar}>
        <div className={styles.container}>
          <div className={styles.topBarContent}>
            <div>Aplikasi Belanja Warga Kecamatan</div>
            <div style={{ display: 'flex', gap: '20px' }}>
              <Link href="/help">Bantuan</Link>
              <Link href="/contact">Kontak</Link>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.mainBar}>
        <div className={styles.container}>
          <div className={styles.mainContent}>
            <Link href="/" className={styles.logo}>
              <div className={styles.logoIcon}>D</div>
              <span className={styles.logoText}>DesaDigital</span>
            </Link>

            <form className={styles.searchWrapper} onSubmit={handleSearch}>
              <div className={styles.searchBar}>
                <div className={styles.searchInputWrapper}>
                  <input
                    type="text"
                    placeholder="Cari sembako, hasil tani, atau warung..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button className={styles.searchBtn} type="submit">
                  <svg viewBox="0 0 24 24">
                    <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                  </svg>
                </button>
              </div>
            </form>

            <div className={styles.actions}>
              <Link href="/buka-toko" className={styles.cartBtn}>
                <span>🏪</span>
                <span>Buka Toko</span>
              </Link>
              <Link href="/cart" className={styles.cartBtn}>
                <span>🛒</span>
                <span>Keranjang</span>
                {mounted && hasHydrated && totalItems > 0 && (
                  <span style={{ color: 'var(--primary)', marginLeft: '4px' }}>({totalItems})</span>
                )}
              </Link>
              {session ? (
                <>
                  <Link href="/dashboard" className={styles.loginBtn}>
                    Dashboard
                  </Link>
                  <a href="/api/auth/logout" className={styles.registerBtn}>
                    Logout
                  </a>
                </>
              ) : loading ? null : (
                <>
                  <Link href="/login" className={styles.loginBtn}>Masuk</Link>
                  <Link href="/register" className={styles.registerBtn}>Daftar</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
