import { z } from "zod";

const isAbsoluteUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const isStorefrontAssetPath = (value: string) => value.startsWith("/api/assets/");

const createOptionalAssetUrlSchema = (message: string) =>
  z
    .string()
    .trim()
    .refine(
      (value) =>
        value.length === 0 || isAbsoluteUrl(value) || isStorefrontAssetPath(value),
      message,
    )
    .optional();

export const createStoreSchema = z.object({
  description: z
    .string()
    .trim()
    .min(20, "Deskripsi toko minimal 20 karakter."),
  location: z.string().trim().min(6, "Lokasi toko wajib diisi."),
  logo: createOptionalAssetUrlSchema(
    "Logo harus berupa URL yang valid atau path /api/assets/*.",
  ),
  name: z.string().trim().min(3, "Nama toko minimal 3 karakter."),
});

export const createProductSchema = z
  .object({
    categoryId: z.string().trim().min(1, "Kategori produk wajib dipilih."),
    description: z
      .string()
      .trim()
      .min(20, "Deskripsi produk minimal 20 karakter."),
    image: createOptionalAssetUrlSchema(
      "Gambar produk harus berupa URL yang valid atau path /api/assets/*.",
    ),
    name: z.string().trim().min(3, "Nama produk minimal 3 karakter."),
    originalPrice: z.coerce.number().int().positive().optional(),
    price: z.coerce.number().int().positive("Harga jual wajib lebih dari 0."),
    stock: z.coerce
      .number()
      .int()
      .nonnegative("Stok tidak boleh bernilai negatif."),
  })
  .refine(
    (value) =>
      value.originalPrice === undefined || value.originalPrice >= value.price,
    {
      message: "Harga coret harus lebih besar atau sama dengan harga jual.",
      path: ["originalPrice"],
    },
  );

export type CreateStoreValues = z.infer<typeof createStoreSchema>;
export type CreateProductValues = z.infer<typeof createProductSchema>;
