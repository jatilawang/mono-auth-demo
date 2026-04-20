export const siteConfig = {
  name: "DesaDigital",
  productName: "DesaDigital",
  eyebrow: "Pasar Digital Kecamatan",
  title: "Belanja Produk Warung & Hasil Tani Terdekat",
  description:
    "Aplikasi belanja warga kecamatan untuk beli sembako, hasil tani, dan produk UMKM lokal dengan harga murah dan pengiriman cepat.",
  links: [
    {
      label: "Masuk",
      href: "/login",
      variant: "primary",
    },
    {
      label: "Daftar",
      href: "/register",
      variant: "secondary",
    },
  ],
  metrics: [
    { label: "Harga", value: "Murah" },
    { label: "Stok", value: "Ready" },
    { label: "Kirim", value: "Cepat" },
  ],
  capabilities: [
    {
      title: "Produk Lokal Terdekat",
      description:
        "Beli barang dari tetangga sendiri. Lebih cepat sampai dan mendukung ekonomi warga.",
    },
    {
      title: "Harga Jujur & Murah",
      description:
        "Harga bersaing langsung dari petani, peternak, dan pemilik warung di wilayah Anda.",
    },
    {
      title: "Bisa COD / Bayar di Tempat",
      description:
        "Warga bisa bayar saat barang sampai di rumah melalui kurir lokal atau pengelola.",
    },
  ],
} as const;

export const siteMetadata = {
  title: `${siteConfig.productName} | Belanja Aman Tetangga Sendiri`,
  description: siteConfig.description,
};
