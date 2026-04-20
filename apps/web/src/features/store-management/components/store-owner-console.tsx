"use client";

import Link from "next/link";
import { useState } from "react";

import type {
  Category,
  Merchant,
  Product,
} from "@/features/catalog/data/catalog-fixtures";
import {
  createProductSchema,
  createStoreSchema,
  type CreateProductValues,
  type CreateStoreValues,
} from "@/features/store-management/lib/schemas";

type StoreOwnerConsoleProps = {
  categories: Category[];
  initialMerchant: Merchant | null;
  initialProducts: Product[];
  owner: {
    displayName: string;
    email?: string;
  };
};

type ApiError = {
  error?: string;
  message?: string;
};

type AssetUploadKind = "product-image" | "store-logo";

type AssetUploadResponse = ApiError & {
  asset?: {
    url?: string;
  };
};

const formatCurrency = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    currency: "IDR",
    minimumFractionDigits: 0,
    style: "currency",
  }).format(price);

export function StoreOwnerConsole({
  categories,
  initialMerchant,
  initialProducts,
  owner,
}: StoreOwnerConsoleProps) {
  const [merchant, setMerchant] = useState(initialMerchant);
  const [products, setProducts] = useState(initialProducts);
  const [storeMessage, setStoreMessage] = useState("");
  const [productMessage, setProductMessage] = useState("");
  const [storeErrors, setStoreErrors] = useState<Record<string, string>>({});
  const [productErrors, setProductErrors] = useState<Record<string, string>>({});
  const [creatingStore, setCreatingStore] = useState(false);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [uploadingStoreLogo, setUploadingStoreLogo] = useState(false);
  const [uploadingProductImage, setUploadingProductImage] = useState(false);
  const [storeForm, setStoreForm] = useState<CreateStoreValues>({
    description: "",
    location: "",
    logo: "",
    name: "",
  });
  const [productForm, setProductForm] = useState<CreateProductValues>({
    categoryId: categories[0]?.id ?? "",
    description: "",
    image: "",
    name: "",
    originalPrice: undefined,
    price: 0,
    stock: 0,
  });

  const uploadAsset = async (file: File, kind: AssetUploadKind) => {
    const formData = new FormData();
    formData.set("file", file);
    formData.set("kind", kind);

    const response = await fetch("/api/my-store/assets", {
      body: formData,
      method: "POST",
    });
    const payload = (await response.json().catch(() => null)) as
      | AssetUploadResponse
      | null;

    if (!response.ok || !payload?.asset?.url) {
      throw new Error(payload?.message ?? "Upload gambar ke MinIO gagal.");
    }

    return payload.asset.url;
  };

  const handleStoreLogoUpload = async (fileList: FileList | null) => {
    const file = fileList?.[0];

    if (!file) {
      return;
    }

    setUploadingStoreLogo(true);
    setStoreMessage("");

    try {
      const logoUrl = await uploadAsset(file, "store-logo");

      setStoreForm((current) => ({
        ...current,
        logo: logoUrl,
      }));
      setStoreErrors((current) => {
        const next = { ...current };
        delete next.logo;
        return next;
      });
      setStoreMessage("Logo berhasil diunggah ke MinIO.");
    } catch (error) {
      setStoreMessage(
        error instanceof Error
          ? error.message
          : "Upload logo toko ke MinIO gagal.",
      );
    } finally {
      setUploadingStoreLogo(false);
    }
  };

  const handleProductImageUpload = async (fileList: FileList | null) => {
    const file = fileList?.[0];

    if (!file) {
      return;
    }

    setUploadingProductImage(true);
    setProductMessage("");

    try {
      const imageUrl = await uploadAsset(file, "product-image");

      setProductForm((current) => ({
        ...current,
        image: imageUrl,
      }));
      setProductErrors((current) => {
        const next = { ...current };
        delete next.image;
        return next;
      });
      setProductMessage("Gambar produk berhasil diunggah ke MinIO.");
    } catch (error) {
      setProductMessage(
        error instanceof Error
          ? error.message
          : "Upload gambar produk ke MinIO gagal.",
      );
    } finally {
      setUploadingProductImage(false);
    }
  };

  const handleCreateStore = async (event: React.FormEvent) => {
    event.preventDefault();
    setStoreMessage("");

    const parsed = createStoreSchema.safeParse(storeForm);
    if (!parsed.success) {
      const nextErrors = Object.fromEntries(
        parsed.error.issues.map((issue) => [issue.path.join("."), issue.message]),
      );
      setStoreErrors(nextErrors);
      return;
    }

    setStoreErrors({});
    setCreatingStore(true);

    try {
      const response = await fetch("/api/my-store", {
        body: JSON.stringify(parsed.data),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | (ApiError & { merchant?: Merchant | null; products?: Product[] })
        | null;

      if (response.status === 409 && payload?.merchant) {
        setMerchant(payload.merchant);
        setProducts(payload.products ?? []);
        setStoreMessage(payload.message ?? "Akun ini sudah memiliki toko.");
        return;
      }

      if (!response.ok || !payload?.merchant) {
        throw new Error(payload?.message ?? "Gagal membuka toko.");
      }

      setMerchant(payload.merchant);
      setProducts(payload.products ?? []);
      setStoreMessage(payload.message ?? "Toko berhasil dibuka.");
      setProductMessage("");
    } catch (error) {
      setStoreMessage(
        error instanceof Error ? error.message : "Gagal membuka toko.",
      );
    } finally {
      setCreatingStore(false);
    }
  };

  const handleCreateProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    setProductMessage("");

    const parsed = createProductSchema.safeParse(productForm);
    if (!parsed.success) {
      const nextErrors = Object.fromEntries(
        parsed.error.issues.map((issue) => [issue.path.join("."), issue.message]),
      );
      setProductErrors(nextErrors);
      return;
    }

    setProductErrors({});
    setCreatingProduct(true);

    try {
      const response = await fetch("/api/my-store/products", {
        body: JSON.stringify(parsed.data),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | (ApiError & { product?: Product; merchant?: Merchant })
        | null;

      if (!response.ok || !payload?.product || !payload.merchant) {
        throw new Error(payload?.message ?? "Gagal menambahkan produk.");
      }

      setMerchant(payload.merchant);
      setProducts((current) => [payload.product!, ...current]);
      setProductMessage(payload.message ?? "Produk berhasil ditambahkan.");
      setProductForm({
        categoryId: categories[0]?.id ?? "",
        description: "",
        image: "",
        name: "",
        originalPrice: undefined,
        price: 0,
        stock: 0,
      });
    } catch (error) {
      setProductMessage(
        error instanceof Error ? error.message : "Gagal menambahkan produk.",
      );
    } finally {
      setCreatingProduct(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:px-6 lg:px-8">
      <section className="grid gap-4 rounded-[2rem] border border-emerald-900/10 bg-[linear-gradient(180deg,rgba(244,250,241,0.96),rgba(255,255,255,0.98))] p-6 shadow-[0_24px_60px_rgba(17,24,39,0.08)] lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <span className="inline-flex w-fit rounded-full bg-emerald-600/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">
            Warga bisa buka toko
          </span>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-[-0.05em] text-slate-900 md:text-5xl">
              {merchant ? "Kelola toko Anda" : "Buka toko untuk mulai jualan"}
            </h1>
            <p className="max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
              Login dan register tetap lewat identity provider. Setelah berhasil
              masuk, setiap warga boleh membuat satu toko, dan hanya pemilik
              session itulah yang boleh menambahkan produk ke toko tersebut.
            </p>
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-slate-200 bg-white/90 p-5">
          <p className="text-sm text-slate-500">Akun aktif</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">
            {owner.displayName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {owner.email || "Email tidak tersedia"}
          </p>
          <div className="mt-4 space-y-2 text-sm text-slate-600">
            <p>Hak akses toko terikat ke session user saat ini.</p>
            <p>Request tambah produk dari user lain akan ditolak API.</p>
          </div>
        </div>
      </section>

      {merchant ? (
        <>
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
            <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={merchant.logo}
                    alt={merchant.name}
                    className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
                  />
                  <div>
                    <h2 className="text-2xl font-semibold text-slate-900">
                      {merchant.name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {merchant.location}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/merchant/${merchant.slug}`}
                  className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
                >
                  Lihat halaman publik
                </Link>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Produk aktif</p>
                  <strong className="mt-2 block text-2xl text-slate-900">
                    {products.length}
                  </strong>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Rating awal</p>
                  <strong className="mt-2 block text-2xl text-slate-900">
                    {merchant.rating.toFixed(1)}
                  </strong>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Status hak akses</p>
                  <strong className="mt-2 block text-lg text-emerald-700">
                    Pemilik terverifikasi
                  </strong>
                </div>
              </div>

              {storeMessage ? (
                <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  {storeMessage}
                </p>
              ) : null}
            </article>

            <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
              <h2 className="text-xl font-semibold text-slate-900">
                Aturan otorisasi
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
                <p>1. Satu akun warga hanya dapat memiliki satu toko.</p>
                <p>
                  2. Produk baru hanya bisa dibuat lewat route `POST /api/my-store/products`
                  dengan session pemilik toko.
                </p>
                <p>
                  3. Data toko dan produk baru otomatis ikut tampil di katalog
                  publik, halaman toko, detail produk, kategori, dan checkout.
                </p>
              </div>
            </article>
          </section>

          <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900">
                    Produk toko
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Daftar produk yang sudah berhasil dipublikasikan.
                  </p>
                </div>
              </div>

              {products.length > 0 ? (
                <div className="mt-5 grid gap-4">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="grid gap-4 rounded-3xl border border-slate-200 p-4 md:grid-cols-[5rem_minmax(0,1fr)_auto]"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-20 w-20 rounded-2xl object-cover"
                      />
                      <div>
                        <Link
                          href={`/product/${product.slug}`}
                          className="text-lg font-semibold text-slate-900 hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-1 text-sm text-slate-600">
                          {product.category} · stok {product.stock}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                          {product.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <strong className="block text-lg text-slate-900">
                          {formatCurrency(product.price)}
                        </strong>
                        {product.originalPrice ? (
                          <span className="text-sm text-slate-400 line-through">
                            {formatCurrency(product.originalPrice)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                  Belum ada produk. Tambahkan produk pertama Anda dari form di
                  sebelah kanan.
                </div>
              )}
            </article>

            <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
              <h2 className="text-2xl font-semibold text-slate-900">
                Tambah produk
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Produk akan otomatis terhubung ke toko milik session ini.
              </p>

              <form className="mt-5 space-y-4" onSubmit={handleCreateProduct}>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-800">
                    Nama produk
                  </label>
                  <input
                    value={productForm.name}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                    placeholder="Contoh: Keripik Pisang Manis 250 gr"
                  />
                  {productErrors.name ? (
                    <p className="text-sm text-rose-600">{productErrors.name}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-800">
                    Kategori
                  </label>
                  <select
                    value={productForm.categoryId}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        categoryId: event.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {productErrors.categoryId ? (
                    <p className="text-sm text-rose-600">
                      {productErrors.categoryId}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-800">
                      Harga jual
                    </label>
                    <input
                      type="number"
                      value={productForm.price || ""}
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          price: Number(event.target.value),
                        }))
                      }
                      className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                      placeholder="25000"
                    />
                    {productErrors.price ? (
                      <p className="text-sm text-rose-600">
                        {productErrors.price}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-800">
                      Harga coret
                    </label>
                    <input
                      type="number"
                      value={productForm.originalPrice || ""}
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          originalPrice: event.target.value
                            ? Number(event.target.value)
                            : undefined,
                        }))
                      }
                      className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                      placeholder="30000"
                    />
                    {productErrors.originalPrice ? (
                      <p className="text-sm text-rose-600">
                        {productErrors.originalPrice}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-800">
                      Stok
                    </label>
                    <input
                      type="number"
                      value={productForm.stock || ""}
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          stock: Number(event.target.value),
                        }))
                      }
                      className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                      placeholder="50"
                    />
                    {productErrors.stock ? (
                      <p className="text-sm text-rose-600">
                        {productErrors.stock}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-800">
                      URL gambar
                    </label>
                    <input
                      value={productForm.image || ""}
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          image: event.target.value,
                        }))
                      }
                      className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                      placeholder="https://... atau upload lewat MinIO"
                    />
                    {productErrors.image ? (
                      <p className="text-sm text-rose-600">
                        {productErrors.image}
                      </p>
                    ) : null}
                    <label className="block text-sm text-slate-600">
                      <span className="mb-2 block font-medium text-slate-800">
                        Upload gambar ke MinIO
                      </span>
                      <input
                        type="file"
                        accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
                        disabled={uploadingProductImage}
                        onChange={(event) => {
                          void handleProductImageUpload(event.target.files);
                          event.target.value = "";
                        }}
                        className="block w-full rounded-2xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-600"
                      />
                    </label>
                    {productForm.image ? (
                      <img
                        src={productForm.image}
                        alt="Preview gambar produk"
                        className="h-24 w-24 rounded-2xl border border-slate-200 object-cover"
                      />
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-800">
                    Deskripsi produk
                  </label>
                  <textarea
                    value={productForm.description}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    rows={5}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                    placeholder="Jelaskan keunggulan produk, ukuran, manfaat, atau detail layanan."
                  />
                  {productErrors.description ? (
                    <p className="text-sm text-rose-600">
                      {productErrors.description}
                    </p>
                  ) : null}
                </div>

                {productMessage ? (
                  <p className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
                    {productMessage}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={creatingProduct || uploadingProductImage}
                  className="w-full rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {creatingProduct
                    ? "Menyimpan produk..."
                    : uploadingProductImage
                      ? "Mengunggah gambar..."
                      : "Tambah produk"}
                </button>
              </form>
            </article>
          </section>
        </>
      ) : (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(20rem,0.8fr)]">
          <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <h2 className="text-2xl font-semibold text-slate-900">
              Form buka toko
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Begitu toko terbentuk, hanya akun ini yang dapat menambahkan
              produk ke dalamnya.
            </p>

            <form className="mt-5 space-y-4" onSubmit={handleCreateStore}>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800">
                  Nama toko
                </label>
                <input
                  value={storeForm.name}
                  onChange={(event) =>
                    setStoreForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                  placeholder="Contoh: Warung Bu Rini"
                />
                {storeErrors.name ? (
                  <p className="text-sm text-rose-600">{storeErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800">
                  Lokasi toko
                </label>
                <input
                  value={storeForm.location}
                  onChange={(event) =>
                    setStoreForm((current) => ({
                      ...current,
                      location: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                  placeholder="Desa Sukamakmur, Kec. Sukamaju"
                />
                {storeErrors.location ? (
                  <p className="text-sm text-rose-600">{storeErrors.location}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800">
                  URL logo toko
                </label>
                <input
                  value={storeForm.logo || ""}
                  onChange={(event) =>
                    setStoreForm((current) => ({
                      ...current,
                      logo: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                  placeholder="Opsional, mis. https://... atau upload lewat MinIO"
                />
                {storeErrors.logo ? (
                  <p className="text-sm text-rose-600">{storeErrors.logo}</p>
                ) : null}
                <label className="block text-sm text-slate-600">
                  <span className="mb-2 block font-medium text-slate-800">
                    Upload logo ke MinIO
                  </span>
                  <input
                    type="file"
                    accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
                    disabled={uploadingStoreLogo}
                    onChange={(event) => {
                      void handleStoreLogoUpload(event.target.files);
                      event.target.value = "";
                    }}
                    className="block w-full rounded-2xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-600"
                  />
                </label>
                {storeForm.logo ? (
                  <img
                    src={storeForm.logo}
                    alt="Preview logo toko"
                    className="h-24 w-24 rounded-2xl border border-slate-200 object-cover"
                  />
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800">
                  Deskripsi toko
                </label>
                <textarea
                  value={storeForm.description}
                  onChange={(event) =>
                    setStoreForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  rows={6}
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
                  placeholder="Jelaskan usaha Anda, produk utama, dan siapa target pembelinya."
                />
                {storeErrors.description ? (
                  <p className="text-sm text-rose-600">
                    {storeErrors.description}
                  </p>
                ) : null}
              </div>

              {storeMessage ? (
                <p className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
                  {storeMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={creatingStore || uploadingStoreLogo}
                className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {creatingStore
                  ? "Membuka toko..."
                  : uploadingStoreLogo
                    ? "Mengunggah logo..."
                    : "Buka toko sekarang"}
              </button>
            </form>
          </article>

          <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <h2 className="text-2xl font-semibold text-slate-900">
              Setelah toko dibuka
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
              <p>1. Toko langsung muncul di daftar merchant publik.</p>
              <p>
                2. Anda mendapatkan dashboard produk di halaman yang sama tanpa
                perlu pindah role.
              </p>
              <p>
                3. Akun lain tidak bisa menyisipkan produk ke toko ini karena
                API selalu membaca kepemilikan dari session.
              </p>
            </div>
          </article>
        </section>
      )}
    </main>
  );
}
