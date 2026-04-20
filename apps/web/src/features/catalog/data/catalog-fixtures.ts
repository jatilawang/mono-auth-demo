import {
  createSeedIllustrationDataUrl,
  createSeedLogoDataUrl,
} from "@/features/catalog/lib/seed-assets";

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  images: string[];
  categoryId: string;
  category: string;
  rating: number;
  reviewCount: number;
  sold: number;
  merchant: {
    id: string;
    name: string;
    rating: number;
    location: string;
  };
  stock: number;
}

export interface Merchant {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo: string;
  rating: number;
  productCount: number;
  joinedDate: string;
  location: string;
}

const categoryArt = (name: string, icon: string, accent: string) =>
  createSeedIllustrationDataUrl({
    accent,
    badge: "Kategori",
    emoji: icon,
    title: name,
  });

const merchantLogo = (name: string, accent: string) =>
  createSeedLogoDataUrl({ accent, label: name });

const productArt = (name: string, category: string, accent: string) =>
  createSeedIllustrationDataUrl({
    accent,
    badge: category,
    emoji: "📦",
    title: name,
  });

export const categories: Category[] = [
  {
    id: "1",
    name: "Pangan Pokok & Sembako",
    slug: "pangan-pokok-sembako",
    icon: "🛒",
    image: categoryArt("Pangan Pokok & Sembako", "🛒", "#15803d"),
  },
  {
    id: "2",
    name: "Pertanian & Sarana Produksi",
    slug: "pertanian-sarana-produksi",
    icon: "🌾",
    image: categoryArt("Pertanian & Sarana Produksi", "🌾", "#65a30d"),
  },
  {
    id: "3",
    name: "Perikanan & Kelautan",
    slug: "perikanan-kelautan",
    icon: "🐟",
    image: categoryArt("Perikanan & Kelautan", "🐟", "#0284c7"),
  },
  {
    id: "4",
    name: "Peternakan & Hasil Ternak",
    slug: "peternakan-hasil-ternak",
    icon: "🐄",
    image: categoryArt("Peternakan & Hasil Ternak", "🐄", "#7c3aed"),
  },
  {
    id: "5",
    name: "Kerajinan & UMKM Lokal",
    slug: "kerajinan-umkm-lokal",
    icon: "🧵",
    image: categoryArt("Kerajinan & UMKM Lokal", "🧵", "#be185d"),
  },
  {
    id: "6",
    name: "Bangunan & Material Desa",
    slug: "bangunan-material-desa",
    icon: "🧱",
    image: categoryArt("Bangunan & Material Desa", "🧱", "#ea580c"),
  },
  {
    id: "7",
    name: "Jasa Bengkel & Transportasi",
    slug: "jasa-bengkel-transportasi",
    icon: "🛵",
    image: categoryArt("Jasa Bengkel & Transportasi", "🛵", "#4b5563"),
  },
  {
    id: "8",
    name: "Kuliner & Olahan Rumahan",
    slug: "kuliner-olahan-rumahan",
    icon: "🍘",
    image: categoryArt("Kuliner & Olahan Rumahan", "🍘", "#dc2626"),
  },
  {
    id: "9",
    name: "Wisata & Ekonomi Kreatif",
    slug: "wisata-ekonomi-kreatif",
    icon: "🏞️",
    image: categoryArt("Wisata & Ekonomi Kreatif", "🏞️", "#0f766e"),
  },
  {
    id: "10",
    name: "Koperasi & Layanan Harian",
    slug: "koperasi-layanan-harian",
    icon: "🤝",
    image: categoryArt("Koperasi & Layanan Harian", "🤝", "#0f766e"),
  },
];

export const merchants: Merchant[] = [
  {
    id: "1",
    name: "BUMDes Pangan Makmur",
    slug: "bumdes-pangan-makmur",
    description: "Penyedia sembako, paket pangan, dan distribusi kebutuhan warga di Kecamatan Sukamaju.",
    logo: merchantLogo("BUMDes Pangan Makmur", "#2e7d32"),
    rating: 4.8,
    productCount: 24,
    joinedDate: "2021-02-14",
    location: "Desa Sukamakmur, Kec. Sukamaju",
  },
  {
    id: "2",
    name: "Toko Tani Sumber Rejeki",
    slug: "toko-tani-sumber-rejeki",
    description: "Sarana produksi tani untuk sawah, hortikultura, dan kebun warga di Kecamatan Sukamaju.",
    logo: merchantLogo("Toko Tani Sumber Rejeki", "#558b2f"),
    rating: 4.9,
    productCount: 38,
    joinedDate: "2020-07-03",
    location: "Desa Wonosari, Kec. Sukamaju",
  },
  {
    id: "3",
    name: "Mina Tirta Sejahtera",
    slug: "mina-tirta-sejahtera",
    description: "Pemasok hasil budidaya air tawar, pakan ikan, dan kebutuhan kolam warga di Kecamatan Sukamaju.",
    logo: merchantLogo("Mina Tirta Sejahtera", "#0277bd"),
    rating: 4.7,
    productCount: 19,
    joinedDate: "2022-01-10",
    location: "Desa Tanjungtirto, Kec. Sukamaju",
  },
  {
    id: "4",
    name: "Koperasi Susu Lestari",
    slug: "koperasi-susu-lestari",
    description: "Hasil peternakan segar dari peternak sapi dan ayam kampung lokal di Kecamatan Sukamaju.",
    logo: merchantLogo("Koperasi Susu Lestari", "#6d4c41"),
    rating: 4.8,
    productCount: 16,
    joinedDate: "2019-11-21",
    location: "Desa Sidomulyo, Kec. Sukamaju",
  },
  {
    id: "5",
    name: "Sanggar Anyam & Batik Desa",
    slug: "sanggar-anyam-batik-desa",
    description: "Produk kerajinan rumah tangga, batik, dan souvenir karya warga di Kecamatan Sukamaju.",
    logo: merchantLogo("Sanggar Anyam & Batik Desa", "#ad1457"),
    rating: 4.9,
    productCount: 27,
    joinedDate: "2021-09-12",
    location: "Desa Girirejo, Kec. Sukamaju",
  },
  {
    id: "6",
    name: "UD Bangunan Maju Bersama",
    slug: "ud-bangunan-maju-bersama",
    description: "Material bangunan skala desa untuk renovasi rumah dan fasilitas umum di Kecamatan Sukamaju.",
    logo: merchantLogo("UD Bangunan Maju Bersama", "#ef6c00"),
    rating: 4.6,
    productCount: 21,
    joinedDate: "2020-05-08",
    location: "Desa Karangrejo, Kec. Sukamaju",
  },
  {
    id: "7",
    name: "Bengkel Karya Mandiri",
    slug: "bengkel-karya-mandiri",
    description: "Jasa servis motor, angkut hasil panen, dan transportasi jarak dekat untuk warga Kecamatan Sukamaju.",
    logo: merchantLogo("Bengkel Karya Mandiri", "#455a64"),
    rating: 4.7,
    productCount: 14,
    joinedDate: "2022-06-18",
    location: "Pasar Kecamatan Sukamaju",
  },
  {
    id: "8",
    name: "Dapur Oleh-Oleh Mbok Narti",
    slug: "dapur-oleh-oleh-mbok-narti",
    description: "Aneka jajanan desa, katering acara, dan paket wisata kuliner di Kecamatan Sukamaju.",
    logo: merchantLogo("Dapur Oleh-Oleh Mbok Narti", "#c62828"),
    rating: 4.8,
    productCount: 31,
    joinedDate: "2021-04-26",
    location: "Desa Sumberagung, Kec. Sukamaju",
  },
  {
    id: "9",
    name: "Koperasi Serba Usaha Mandiri",
    slug: "koperasi-serba-usaha-mandiri",
    description: "Layanan harian warga: PPOB, paket usaha kecil, dan kebutuhan rumah tangga di Kecamatan Sukamaju.",
    logo: merchantLogo("Koperasi Serba Usaha Mandiri", "#00897b"),
    rating: 4.7,
    productCount: 18,
    joinedDate: "2020-10-05",
    location: "Balai Desa Sukamakmur, Kec. Sukamaju",
  },
];

export const products: Product[] = [
  {
    id: "1",
    name: "Beras Premium Gapoktan 25 Kg",
    slug: "beras-premium-gapoktan-25-kg",
    description:
      "Beras premium hasil panen petani lokal dengan kualitas pulen. Cocok untuk kebutuhan rumah tangga, warung makan, dan program pangan desa.",
    price: 365000,
    originalPrice: 390000,
    image: productArt("Beras Premium Gapoktan 25 Kg", "Pangan Pokok & Sembako", "#15803d"),
    images: [productArt("Beras Premium Gapoktan 25 Kg", "Pangan Pokok & Sembako", "#15803d")],
    categoryId: "1",
    category: "Pangan Pokok & Sembako",
    rating: 4.8,
    reviewCount: 186,
    sold: 1240,
    merchant: {
      id: "1",
      name: "BUMDes Pangan Makmur",
      rating: 4.8,
      location: "Desa Sukamakmur, Kec. Sukamaju",
    },
    stock: 90,
  },
  {
    id: "2",
    name: "Paket Sembako Warga Bulanan",
    slug: "paket-sembako-warga-bulanan",
    description:
      "Paket berisi beras, minyak goreng, gula, mie, teh, dan kebutuhan dapur dasar untuk mendukung belanja rutin rumah tangga di tingkat RT/RW.",
    price: 185000,
    originalPrice: 205000,
    image: productArt("Paket Sembako Warga Bulanan", "Pangan Pokok & Sembako", "#15803d"),
    images: [productArt("Paket Sembako Warga Bulanan", "Pangan Pokok & Sembako", "#15803d")],
    categoryId: "1",
    category: "Pangan Pokok & Sembako",
    rating: 4.7,
    reviewCount: 132,
    sold: 860,
    merchant: {
      id: "9",
      name: "Koperasi Serba Usaha Mandiri",
      rating: 4.7,
      location: "Balai Desa Sukamakmur, Kec. Sukamaju",
    },
    stock: 120,
  },
  {
    id: "3",
    name: "Pupuk NPK Granul 50 Kg",
    slug: "pupuk-npk-granul-50-kg",
    description:
      "Pupuk untuk sawah dan tanaman hortikultura dengan distribusi rutin ke kelompok tani. Cocok untuk padi, jagung, dan sayuran dataran rendah.",
    price: 325000,
    image: productArt("Pupuk NPK Granul 50 Kg", "Pertanian & Sarana Produksi", "#65a30d"),
    images: [productArt("Pupuk NPK Granul 50 Kg", "Pertanian & Sarana Produksi", "#65a30d")],
    categoryId: "2",
    category: "Pertanian & Sarana Produksi",
    rating: 4.9,
    reviewCount: 104,
    sold: 740,
    merchant: {
      id: "2",
      name: "Toko Tani Sumber Rejeki",
      rating: 4.9,
      location: "Desa Wonosari, Kec. Sukamaju",
    },
    stock: 70,
  },
  {
    id: "4",
    name: "Bibit Cabai Rawit Merah 100 Gram",
    slug: "bibit-cabai-rawit-merah-100-gram",
    description:
      "Bibit unggul untuk petani kebun dan pekarangan rumah. Daya tumbuh tinggi dengan rekomendasi penanaman untuk musim kemarau awal.",
    price: 48000,
    image: productArt("Bibit Cabai Rawit Merah 100 Gram", "Pertanian & Sarana Produksi", "#65a30d"),
    images: [productArt("Bibit Cabai Rawit Merah 100 Gram", "Pertanian & Sarana Produksi", "#65a30d")],
    categoryId: "2",
    category: "Pertanian & Sarana Produksi",
    rating: 4.8,
    reviewCount: 88,
    sold: 930,
    merchant: {
      id: "2",
      name: "Toko Tani Sumber Rejeki",
      rating: 4.9,
      location: "Desa Wonosari, Kec. Sukamaju",
    },
    stock: 210,
  },
  {
    id: "5",
    name: "Pakan Ikan Lele Apung 30 Kg",
    slug: "pakan-ikan-lele-apung-30-kg",
    description:
      "Pakan untuk budidaya kolam rakyat di Kecamatan Sukamaju dengan kebutuhan protein seimbang. Banyak dipakai peternak lele dan nila skala rumah tangga.",
    price: 358000,
    originalPrice: 372000,
    image: productArt("Pakan Ikan Lele Apung 30 Kg", "Perikanan & Kelautan", "#0284c7"),
    images: [productArt("Pakan Ikan Lele Apung 30 Kg", "Perikanan & Kelautan", "#0284c7")],
    categoryId: "3",
    category: "Perikanan & Kelautan",
    rating: 4.7,
    reviewCount: 64,
    sold: 510,
    merchant: {
      id: "3",
      name: "Mina Tirta Sejahtera",
      rating: 4.7,
      location: "Desa Tanjungtirto, Kec. Sukamaju",
    },
    stock: 55,
  },
  {
    id: "6",
    name: "Ikan Asap Tongkol 1 Kg",
    slug: "ikan-asap-tongkol-1-kg",
    description:
      "Hasil olahan ikan air tawar dan pengasapan tradisional warga kecamatan. Cocok untuk dijual kembali oleh warung makan dan toko oleh-oleh lokal.",
    price: 92000,
    image: productArt("Ikan Asap Tongkol 1 Kg", "Perikanan & Kelautan", "#0284c7"),
    images: [productArt("Ikan Asap Tongkol 1 Kg", "Perikanan & Kelautan", "#0284c7")],
    categoryId: "3",
    category: "Perikanan & Kelautan",
    rating: 4.6,
    reviewCount: 57,
    sold: 480,
    merchant: {
      id: "3",
      name: "Mina Tirta Sejahtera",
      rating: 4.7,
      location: "Desa Tanjungtirto, Kec. Sukamaju",
    },
    stock: 140,
  },
  {
    id: "7",
    name: "Telur Ayam Kampung 1 Tray",
    slug: "telur-ayam-kampung-1-tray",
    description:
      "Telur segar dari peternak lokal dengan rantai distribusi pendek. Banyak digunakan oleh rumah tangga, toko kue, dan usaha kuliner harian.",
    price: 68000,
    image: productArt("Telur Ayam Kampung 1 Tray", "Peternakan & Hasil Ternak", "#7c3aed"),
    images: [productArt("Telur Ayam Kampung 1 Tray", "Peternakan & Hasil Ternak", "#7c3aed")],
    categoryId: "4",
    category: "Peternakan & Hasil Ternak",
    rating: 4.8,
    reviewCount: 91,
    sold: 1160,
    merchant: {
      id: "4",
      name: "Koperasi Susu Lestari",
      rating: 4.8,
      location: "Desa Sidomulyo, Kec. Sukamaju",
    },
    stock: 175,
  },
  {
    id: "8",
    name: "Susu Sapi Segar Pasteurisasi 1 Liter",
    slug: "susu-sapi-segar-pasteurisasi-1-liter",
    description:
      "Susu segar dari peternak setempat yang dipasteurisasi harian. Menjadi produk andalan koperasi untuk pasar sekolah, kafe, dan rumah tangga.",
    price: 22000,
    image: productArt("Susu Sapi Segar Pasteurisasi 1 Liter", "Peternakan & Hasil Ternak", "#7c3aed"),
    images: [productArt("Susu Sapi Segar Pasteurisasi 1 Liter", "Peternakan & Hasil Ternak", "#7c3aed")],
    categoryId: "4",
    category: "Peternakan & Hasil Ternak",
    rating: 4.9,
    reviewCount: 118,
    sold: 1690,
    merchant: {
      id: "4",
      name: "Koperasi Susu Lestari",
      rating: 4.8,
      location: "Desa Sidomulyo, Kec. Sukamaju",
    },
    stock: 260,
  },
  {
    id: "9",
    name: "Anyaman Bambu Parcel UMKM",
    slug: "anyaman-bambu-parcel-umkm",
    description:
      "Keranjang anyaman bambu buatan perajin desa untuk parcel, hampers, dan display produk UMKM. Mendukung ekonomi kreatif rumah tangga.",
    price: 85000,
    originalPrice: 98000,
    image: productArt("Anyaman Bambu Parcel UMKM", "Kerajinan & UMKM Lokal", "#be185d"),
    images: [productArt("Anyaman Bambu Parcel UMKM", "Kerajinan & UMKM Lokal", "#be185d")],
    categoryId: "5",
    category: "Kerajinan & UMKM Lokal",
    rating: 4.8,
    reviewCount: 73,
    sold: 420,
    merchant: {
      id: "5",
      name: "Sanggar Anyam & Batik Desa",
      rating: 4.9,
      location: "Desa Girirejo, Kec. Sukamaju",
    },
    stock: 95,
  },
  {
    id: "10",
    name: "Batik Tulis Motif Lereng Daerah",
    slug: "batik-tulis-motif-lereng-daerah",
    description:
      "Kain batik tulis karya pengrajin lokal yang diproduksi dalam jumlah terbatas. Cocok untuk oleh-oleh, seragam komunitas, dan koleksi budaya daerah.",
    price: 275000,
    image: productArt("Batik Tulis Motif Lereng Daerah", "Kerajinan & UMKM Lokal", "#be185d"),
    images: [productArt("Batik Tulis Motif Lereng Daerah", "Kerajinan & UMKM Lokal", "#be185d")],
    categoryId: "5",
    category: "Kerajinan & UMKM Lokal",
    rating: 4.9,
    reviewCount: 66,
    sold: 310,
    merchant: {
      id: "5",
      name: "Sanggar Anyam & Batik Desa",
      rating: 4.9,
      location: "Desa Girirejo, Kec. Sukamaju",
    },
    stock: 44,
  },
  {
    id: "11",
    name: "Batako Press Kuat Tekan Tinggi",
    slug: "batako-press-kuat-tekan-tinggi",
    description:
      "Material bangunan untuk renovasi rumah warga, saluran air, dan fasilitas desa. Siap antar untuk proyek skala kecil dan menengah.",
    price: 3200,
    image: productArt("Batako Press Kuat Tekan Tinggi", "Bangunan & Material Desa", "#ea580c"),
    images: [productArt("Batako Press Kuat Tekan Tinggi", "Bangunan & Material Desa", "#ea580c")],
    categoryId: "6",
    category: "Bangunan & Material Desa",
    rating: 4.6,
    reviewCount: 49,
    sold: 5200,
    merchant: {
      id: "6",
      name: "UD Bangunan Maju Bersama",
      rating: 4.6,
      location: "Desa Karangrejo, Kec. Sukamaju",
    },
    stock: 8000,
  },
  {
    id: "12",
    name: "Paket Servis Motor + Ganti Oli",
    slug: "paket-servis-motor-ganti-oli",
    description:
      "Layanan perawatan motor harian untuk pekerja, pedagang pasar, dan kurir desa. Termasuk cek rem, rantai, busi, serta penggantian oli mesin.",
    price: 95000,
    originalPrice: 110000,
    image: productArt("Paket Servis Motor + Ganti Oli", "Jasa Bengkel & Transportasi", "#4b5563"),
    images: [productArt("Paket Servis Motor + Ganti Oli", "Jasa Bengkel & Transportasi", "#4b5563")],
    categoryId: "7",
    category: "Jasa Bengkel & Transportasi",
    rating: 4.8,
    reviewCount: 127,
    sold: 980,
    merchant: {
      id: "7",
      name: "Bengkel Karya Mandiri",
      rating: 4.7,
      location: "Pasar Kecamatan Sukamaju",
    },
    stock: 45,
  },
  {
    id: "13",
    name: "Keripik Singkong Balado 5 Pack",
    slug: "keripik-singkong-balado-5-pack",
    description:
      "Olahan rumahan dari singkong petani sekitar, dikemas untuk pasar oleh-oleh, warung, dan penjualan daring UMKM lokal.",
    price: 58000,
    image: productArt("Keripik Singkong Balado 5 Pack", "Kuliner & Olahan Rumahan", "#dc2626"),
    images: [productArt("Keripik Singkong Balado 5 Pack", "Kuliner & Olahan Rumahan", "#dc2626")],
    categoryId: "8",
    category: "Kuliner & Olahan Rumahan",
    rating: 4.8,
    reviewCount: 152,
    sold: 1440,
    merchant: {
      id: "8",
      name: "Dapur Oleh-Oleh Mbok Narti",
      rating: 4.8,
      location: "Desa Sumberagung, Kec. Sukamaju",
    },
    stock: 180,
  },
  {
    id: "14",
    name: "Paket Wisata Edukasi Sawah & UMKM",
    slug: "paket-wisata-edukasi-sawah-umkm",
    description:
      "Paket kunjungan kelompok ke lahan sawah, dapur olahan, dan sentra UMKM dalam Kecamatan Sukamaju. Cocok untuk sekolah, komunitas, dan wisata keluarga akhir pekan.",
    price: 45000,
    image: productArt("Paket Wisata Edukasi Sawah & UMKM", "Wisata & Ekonomi Kreatif", "#0f766e"),
    images: [productArt("Paket Wisata Edukasi Sawah & UMKM", "Wisata & Ekonomi Kreatif", "#0f766e")],
    categoryId: "9",
    category: "Wisata & Ekonomi Kreatif",
    rating: 4.7,
    reviewCount: 59,
    sold: 390,
    merchant: {
      id: "8",
      name: "Dapur Oleh-Oleh Mbok Narti",
      rating: 4.8,
      location: "Desa Sumberagung, Kec. Sukamaju",
    },
    stock: 120,
  },
  {
    id: "15",
    name: "Layanan PPOB Listrik, Air, dan Internet",
    slug: "layanan-ppob-listrik-air-dan-internet",
    description:
      "Layanan pembayaran tagihan harian untuk warga desa, termasuk listrik, air, internet, dan token prabayar melalui koperasi setempat.",
    price: 2500,
    image: productArt("Layanan PPOB Listrik, Air, dan Internet", "Koperasi & Layanan Harian", "#0f766e"),
    images: [productArt("Layanan PPOB Listrik, Air, dan Internet", "Koperasi & Layanan Harian", "#0f766e")],
    categoryId: "10",
    category: "Koperasi & Layanan Harian",
    rating: 4.7,
    reviewCount: 143,
    sold: 2840,
    merchant: {
      id: "9",
      name: "Koperasi Serba Usaha Mandiri",
      rating: 4.7,
      location: "Balai Desa Sukamakmur, Kec. Sukamaju",
    },
    stock: 999,
  },
];
