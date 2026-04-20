"use client";

import { useCart } from "@/features/cart/store/cart-store";
import { createSeedAvatarDataUrl } from "@/features/catalog/lib/seed-assets";
import { Header } from "@/features/storefront/components/header";
import { useState, useEffect } from "react";
import styles from "./page.module.css";

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  joinDate: string;
}

interface Address {
  id: string;
  label: string;
  address: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

interface Order {
  id: string;
  date: string;
  total: number;
  status: "pending" | "paid" | "processed" | "shipped" | "delivered";
  items: { name: string; quantity: number; price: number }[];
  trackingNumber?: string;
}

const mockUser: User = {
  id: "1",
  name: "Siti Rahma",
  email: "siti.rahma@example.com",
  phone: "+6281299988877",
  avatar: createSeedAvatarDataUrl({
    accent: "#03ac0e",
    name: "Siti Rahma",
  }),
  joinDate: "2024-06-15",
};

const mockAddresses: Address[] = [
  {
    id: "1",
    label: "Rumah",
    address: "Dusun Krajan RT 03 RW 02, Desa Sukamakmur",
    city: "Kec. Sukamaju",
    postalCode: "57711",
    isDefault: true,
  },
  {
    id: "2",
    label: "Toko",
    address: "Kios Pasar Kecamatan Blok B No. 7, Desa Wonosari",
    city: "Kec. Sukamaju",
    postalCode: "57712",
    isDefault: false,
  },
];

const mockOrders: Order[] = [
  {
    id: "ORD-2026-001",
    date: "2026-04-15",
    total: 365000,
    status: "delivered",
    items: [{ name: "Beras Premium Gapoktan 25 Kg", quantity: 1, price: 365000 }],
    trackingNumber: "JNE/TRK/123456",
  },
  {
    id: "ORD-2026-002",
    date: "2026-04-12",
    total: 95000,
    status: "shipped",
    items: [{ name: "Paket Servis Motor + Ganti Oli", quantity: 1, price: 95000 }],
    trackingNumber: "JNE/TRK/789012",
  },
  {
    id: "ORD-2026-003",
    date: "2026-04-10",
    total: 58000,
    status: "processed",
    items: [{ name: "Keripik Singkong Balado 5 Pack", quantity: 1, price: 58000 }],
  },
  {
    id: "ORD-2026-004",
    date: "2026-04-08",
    total: 70500,
    status: "paid",
    items: [
      { name: "Layanan PPOB Listrik, Air, dan Internet", quantity: 1, price: 2500 },
      { name: "Susu Sapi Segar Pasteurisasi 1 Liter", quantity: 3, price: 22000 },
    ],
  },
];

type TabType = "orders" | "addresses" | "settings" | "security";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

function getStatusLabel(status: Order["status"]): string {
  const labels = {
    pending: "Menunggu Pembayaran",
    paid: "Lunas - Diproses",
    processed: "Sedang Dikemas",
    shipped: "Dalam Pengiriman",
    delivered: "Selesai",
  };
  return labels[status];
}

function getStatusColor(status: Order["status"]): string {
  const colors: Record<string, string> = {
    pending: styles.statusPending!,
    paid: styles.statusPaid!,
    processed: styles.statusProcessed!,
    shipped: styles.statusShipped!,
    delivered: styles.statusDelivered!,
  };
  return colors[status] || "";
}

export default function ProfilePage() {
  const { items: cartItems } = useCart();
  const [activeTab, setActiveTab] = useState<TabType>("orders");
  const [user, setUser] = useState<User>(mockUser);
  const [addresses, setAddresses] = useState<Address[]>(mockAddresses);
  const [wishlistCount, setWishlistCount] = useState(4);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState<Partial<Address>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("wishlist");
    if (saved) {
      try {
        setWishlistCount(JSON.parse(saved).length || 0);
      } catch {
        setWishlistCount(0);
      }
    }
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (newAddress.address && newAddress.label) {
      setAddresses([
        ...addresses,
        {
          ...newAddress,
          id: Date.now().toString(),
          isDefault: false,
        } as Address,
      ]);
      setNewAddress({});
      setShowAddressForm(false);
    }
  };

  const setDefaultAddress = (id: string) => {
    setAddresses(addresses.map((a) => ({ ...a, isDefault: a.id === id })));
  };

  const deleteAddress = (id: string) => {
    setAddresses(addresses.filter((a) => a.id !== id));
  };

  const orderCount = mockOrders.length;
  const totalSpent = mockOrders.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.profileHeader}>
          <img src={user.avatar} alt={user.name} className={styles.avatar} />
          <div className={styles.userInfo}>
            <h1>{user.name}</h1>
            <p>{user.email}</p>
            <p>{user.phone}</p>
            <span className={styles.joinDate}>
              Bergabung{" "}
              {new Date(user.joinDate).toLocaleDateString("id-ID", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        <div className={styles.stats}>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{orderCount}</span>
            <span className={styles.statLabel}>Pesanan</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{formatPrice(totalSpent)}</span>
            <span className={styles.statLabel}>Total Belanja</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{wishlistCount}</span>
            <span className={styles.statLabel}>Wishlist</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{cartItems.length}</span>
            <span className={styles.statLabel}>Keranjang</span>
          </div>
        </div>

        <div className={styles.tabs}>
          <button
            className={activeTab === "orders" ? styles.active : ""}
            onClick={() => setActiveTab("orders")}
          >
            📦 Pesanan Saya
          </button>
          <button
            className={activeTab === "addresses" ? styles.active : ""}
            onClick={() => setActiveTab("addresses")}
          >
            📍 Alamat
          </button>
          <button
            className={activeTab === "settings" ? styles.active : ""}
            onClick={() => setActiveTab("settings")}
          >
            ⚙️ Pengaturan
          </button>
          <button
            className={activeTab === "security" ? styles.active : ""}
            onClick={() => setActiveTab("security")}
          >
            🔐 Keamanan
          </button>
        </div>

        <div className={styles.content}>
          {activeTab === "orders" && (
            <div className={styles.orders}>
              <h2>Riwayat Pesanan</h2>
              {mockOrders.map((order) => (
                <div key={order.id} className={styles.orderCard}>
                  <div
                    className={styles.orderHeader}
                    onClick={() =>
                      setExpandedOrder(
                        expandedOrder === order.id ? null : order.id,
                      )
                    }
                  >
                    <div>
                      <span className={styles.orderId}>{order.id}</span>
                      <span className={styles.orderDate}>
                        {new Date(order.date).toLocaleDateString("id-ID")}
                      </span>
                    </div>
                    <span
                      className={`${styles.orderStatus} ${getStatusColor(order.status)}`}
                    >
                      {getStatusLabel(order.status)}
                    </span>
                  </div>

                  {expandedOrder === order.id && (
                    <div className={styles.orderDetails}>
                      <div className={styles.orderItems}>
                        {order.items.map((item, idx) => (
                          <div key={idx} className={styles.orderItem}>
                            <span>
                              {item.quantity}x {item.name}
                            </span>
                            <span>{formatPrice(item.price)}</span>
                          </div>
                        ))}
                      </div>
                      <div className={styles.orderTotal}>
                        <span>Total</span>
                        <span>{formatPrice(order.total)}</span>
                      </div>
                      {order.trackingNumber && (
                        <div className={styles.tracking}>
                          <span>No. Resi:</span>
                          <span>{order.trackingNumber}</span>
                        </div>
                      )}
                      <div className={styles.orderTimeline}>
                        <div
                          className={
                            styles.timelineItem + " " + styles.completed
                          }
                        >
                          <span className={styles.dot}></span>
                          <span>Pesanan Dibuat</span>
                        </div>
                        <div
                          className={
                            styles.timelineItem +
                            " " +
                            (order.status !== "pending" ? styles.completed : "")
                          }
                        >
                          <span className={styles.dot}></span>
                          <span>Pembayaran</span>
                        </div>
                        <div
                          className={
                            styles.timelineItem +
                            " " +
                            ([
                              "paid",
                              "processed",
                              "shipped",
                              "delivered",
                            ].includes(order.status)
                              ? styles.completed
                              : "")
                          }
                        >
                          <span className={styles.dot}></span>
                          <span>Dikemas</span>
                        </div>
                        <div
                          className={
                            styles.timelineItem +
                            " " +
                            (["shipped", "delivered"].includes(order.status)
                              ? styles.completed
                              : "")
                          }
                        >
                          <span className={styles.dot}></span>
                          <span>Dikirim</span>
                        </div>
                        <div
                          className={
                            styles.timelineItem +
                            " " +
                            (order.status === "delivered"
                              ? styles.completed
                              : "")
                          }
                        >
                          <span className={styles.dot}></span>
                          <span>Diterima</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === "addresses" && (
            <div className={styles.addresses}>
              <div className={styles.addressHeader}>
                <h2>Alamat Pengiriman</h2>
                <button
                  onClick={() => setShowAddressForm(!showAddressForm)}
                  className={styles.addAddressBtn}
                >
                  + Tambah Alamat
                </button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleAddAddress}
                  className={styles.addressForm}
                >
                  <div className={styles.field}>
                    <label>Label (Rumah/Kantor)</label>
                    <input
                      type="text"
                      placeholder="Rumah"
                      value={newAddress.label || ""}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, label: e.target.value })
                      }
                    />
                  </div>
                  <div className={styles.field}>
                    <label>Alamat</label>
                    <textarea
                      placeholder="Jl. ..."
                      value={newAddress.address || ""}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          address: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className={styles.fieldRow}>
                    <div className={styles.field}>
                      <label>Kota</label>
                      <input
                        type="text"
                        value={newAddress.city || ""}
                        onChange={(e) =>
                          setNewAddress({ ...newAddress, city: e.target.value })
                        }
                      />
                    </div>
                    <div className={styles.field}>
                      <label>Kode Pos</label>
                      <input
                        type="text"
                        value={newAddress.postalCode || ""}
                        onChange={(e) =>
                          setNewAddress({
                            ...newAddress,
                            postalCode: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <button type="submit" className={styles.saveBtn}>
                    Simpan Alamat
                  </button>
                </form>
              )}

              <div className={styles.addressList}>
                {addresses.map((addr) => (
                  <div key={addr.id} className={styles.addressCard}>
                    <div className={styles.addressLabel}>
                      {addr.label}
                      {addr.isDefault && (
                        <span className={styles.defaultBadge}>Utama</span>
                      )}
                    </div>
                    <p className={styles.addressText}>{addr.address}</p>
                    <p className={styles.addressCity}>
                      {addr.city} {addr.postalCode}
                    </p>
                    <div className={styles.addressActions}>
                      {!addr.isDefault && (
                        <button onClick={() => setDefaultAddress(addr.id)}>
                          Jadikan Utama
                        </button>
                      )}
                      <button
                        onClick={() => deleteAddress(addr.id)}
                        className={styles.deleteBtn}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className={styles.settings}>
              <h2>Pengaturan Akun</h2>
              <form onSubmit={handleSaveProfile} className={styles.form}>
                <div className={styles.field}>
                  <label>Nama Lengkap</label>
                  <input
                    type="text"
                    value={user.name}
                    onChange={(e) => setUser({ ...user, name: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label>Email</label>
                  <input
                    type="email"
                    value={user.email}
                    onChange={(e) =>
                      setUser({ ...user, email: e.target.value })
                    }
                  />
                </div>
                <div className={styles.field}>
                  <label>No. HP</label>
                  <input
                    type="tel"
                    value={user.phone}
                    onChange={(e) =>
                      setUser({ ...user, phone: e.target.value })
                    }
                  />
                </div>
                <button
                  type="submit"
                  className={`${styles.saveBtn} ${saved ? styles.saved : ""}`}
                >
                  {saved ? "✓ Tersimpan!" : "Simpan Perubahan"}
                </button>
              </form>

              <div className={styles.settingsSection}>
                <h3>Notifikasi</h3>
                <div className={styles.toggle}>
                  <label>
                    <input type="checkbox" defaultChecked /> Email notifikasi
                    pesanan
                  </label>
                </div>
                <div className={styles.toggle}>
                  <label>
                    <input type="checkbox" defaultChecked /> SMS notifikasi
                    promo
                  </label>
                </div>
                <div className={styles.toggle}>
                  <label>
                    <input type="checkbox" /> Newsletter
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className={styles.security}>
              <h2>Keamanan Akun</h2>

              <div className={styles.securitySection}>
                <h3>Ubah Password</h3>
                <form className={styles.form}>
                  <div className={styles.field}>
                    <label>Password Lama</label>
                    <input type="password" placeholder="********" />
                  </div>
                  <div className={styles.field}>
                    <label>Password Baru</label>
                    <input type="password" placeholder="********" />
                  </div>
                  <div className={styles.field}>
                    <label>Konfirmasi Password</label>
                    <input type="password" placeholder="********" />
                  </div>
                  <button type="submit" className={styles.saveBtn}>
                    Ubah Password
                  </button>
                </form>
              </div>

              <div className={styles.securitySection}>
                <h3>Two-Factor Authentication</h3>
                <p>Tambahkan lapisan keamanan ekstra dengan 2FA</p>
                <button className={styles.enableBtn}>Aktifkan 2FA</button>
              </div>

              <div className={styles.securitySection}>
                <h3>Riwayat Login</h3>
                <div className={styles.loginHistory}>
                  <div className={styles.loginItem}>
                    <span className={styles.device}>💻 Chrome - Windows</span>
                    <span className={styles.location}>Kec. Sukamaju</span>
                    <span className={styles.time}>Sekarang</span>
                  </div>
                  <div className={styles.loginItem}>
                    <span className={styles.device}>📱 Safari - iOS</span>
                    <span className={styles.location}>Kec. Sukamaju</span>
                    <span className={styles.time}>2 hari lalu</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
