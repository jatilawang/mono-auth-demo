import { z } from "zod";

export const shippingMethodSchema = z.enum(["delivery", "pickup"]);

export const checkoutFormSchema = z
  .object({
    shippingMethod: shippingMethodSchema,
    deliveryAddress: z
      .string()
      .trim()
      .min(10, "Alamat pengiriman harus diisi minimal 10 karakter.")
      .max(500, "Alamat pengiriman terlalu panjang.")
      .optional(),
    storePickupAddress: z
      .string()
      .trim()
      .max(500, "Alamat terlalu panjang.")
      .optional(),
    notes: z.string().trim().max(300, "Catatan maksimal 300 karakter."),
  })
  .superRefine((data, ctx) => {
    if (data.shippingMethod === "delivery" && !data.deliveryAddress?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryAddress"],
        message: "Alamat pengiriman harus diisi.",
      });
    }
    if (data.shippingMethod === "pickup" && !data.storePickupAddress?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["storePickupAddress"],
        message: "Pilih titik pickup.",
      });
    }
  });

export const checkoutItemSchema = z.object({
  productId: z.string().min(1, "Produk checkout tidak valid."),
  quantity: z
    .number()
    .int("Kuantitas harus berupa bilangan bulat.")
    .positive("Kuantitas minimal 1.")
    .max(99, "Kuantitas terlalu besar."),
});

export const checkoutPayloadSchema = z.object({
  shippingMethod: checkoutFormSchema.shape.shippingMethod,
  deliveryAddress: checkoutFormSchema.shape.deliveryAddress,
  storePickupAddress: checkoutFormSchema.shape.storePickupAddress,
  notes: checkoutFormSchema.shape.notes.transform(
    (value) => value || undefined,
  ),
  items: z
    .array(checkoutItemSchema)
    .min(1, "Keranjang checkout tidak boleh kosong."),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
