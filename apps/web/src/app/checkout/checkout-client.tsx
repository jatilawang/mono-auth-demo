"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/features/experience-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/features/experience-ui/components/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/features/experience-ui/components/form";
import { Textarea } from "@/features/experience-ui/components/textarea";
import {
  checkoutFormSchema,
  type CheckoutFormValues,
} from "@/features/checkout/lib/checkout-schema";
import { useCart } from "@/features/cart/store/cart-store";
import { Header } from "@/features/storefront/components/header";
import { formatCurrency } from "@/features/experience-ui/lib/utils";

const STORE_LOCATIONS = [
  {
    id: "pasar-sukamaju",
    name: "Pasar Kecamatan Sukamaju",
    address: "Jl. Pasar Raya No. 1, Desa Sukamaju, Kec. Sukamaju",
  },
  {
    id: "balai-desa-sukamakmur",
    name: "Balai Desa Sukamakmur",
    address: "Jl. Desa Sukamakmur No. 5, Kec. Sukamaju",
  },
];

interface CheckoutPageContentProps {
  customer: {
    email: string;
    name: string;
  };
}

type CheckoutResponse = {
  order?: {
    deliveryAddress: string;
    id: string;
    placedAt: string;
    shippingFee: number;
    subtotal: number;
    total: number;
  };
  message?: string;
};

export function CheckoutPageContent({ customer }: CheckoutPageContentProps) {
  const { clearCart, hasHydrated, items, totalItems, totalPrice } = useCart();
  const [error, setError] = useState("");
  const [completedOrder, setCompletedOrder] =
    useState<CheckoutResponse["order"]>();

  const [shippingMethod, setShippingMethod] = useState<"delivery" | "pickup">(
    "delivery",
  );

  const shippingFee =
    items.length > 0
      ? shippingMethod === "pickup"
        ? 0
        : totalPrice >= 500_000
          ? 0
          : 18_000
      : 0;
  const grandTotal = totalPrice + shippingFee;
  const defaultDeliveryAddress = `${customer.name}\n${customer.email}\nJl. Jenderal Sudirman No. 12, Jakarta Selatan`;

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      shippingMethod: "delivery",
      deliveryAddress: defaultDeliveryAddress,
      storePickupAddress: "",
      notes: "",
    },
  });
  const watchedShippingMethod = form.watch("shippingMethod");

  useEffect(() => {
    form.reset({
      shippingMethod: "delivery",
      deliveryAddress: defaultDeliveryAddress,
      storePickupAddress: "",
      notes: "",
    });
  }, [defaultDeliveryAddress, form]);

  useEffect(() => {
    const method = watchedShippingMethod ?? "delivery";
    setShippingMethod(method);
    if (method === "delivery") {
      form.clearErrors("deliveryAddress");
    } else {
      form.clearErrors("storePickupAddress");
    }
  }, [form, watchedShippingMethod]);

  async function handleCheckout(values: CheckoutFormValues) {
    setError("");

    const method = values.shippingMethod ?? "delivery";
    const address =
      method === "delivery"
        ? values.deliveryAddress
        : values.storePickupAddress;

    try {
      const response = await fetch("/api/orders/checkout", {
        body: JSON.stringify({
          shippingMethod: method,
          deliveryAddress: address,
          items: items.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
          notes: values.notes,
        }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

      const payload = (await response
        .json()
        .catch(() => null)) as CheckoutResponse | null;

      if (!response.ok || !payload?.order) {
        throw new Error(payload?.message ?? "Checkout gagal diproses.");
      }

      setCompletedOrder(payload.order);
      clearCart();
      form.reset({
        shippingMethod: "delivery",
        deliveryAddress: defaultDeliveryAddress,
        storePickupAddress: "",
        notes: "",
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Checkout gagal diproses.",
      );
    }
  }

  return (
    <div className="min-h-svh bg-[radial-gradient(circle_at_top,rgba(245,206,143,0.18),transparent_28%),linear-gradient(180deg,#fbf7f0_0%,#f4efe5_32%,#eee5d7_100%)]">
      <Header />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 md:px-6 lg:px-8">
        <section className="grid gap-4 rounded-[2rem] border border-border/70 bg-surface-1/95 p-6 shadow-[0_24px_60px_rgba(32,49,72,0.08)] lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-end">
          <div>
            <span className="inline-flex rounded-full bg-primary/6 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Protected checkout
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-foreground md:text-5xl">
              Checkout buyer yang benar-benar diproteksi session app.
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
              Route ini hanya terbuka untuk user login. Submit order juga
              divalidasi ulang di API web sebelum data disimpan ke server.
            </p>
          </div>

          <Card className="border-primary/10 bg-background/75 shadow-none">
            <CardHeader className="gap-1">
              <CardDescription>Akun aktif</CardDescription>
              <CardTitle className="text-xl">{customer.name}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {customer.email || "Email tidak tersedia"}
            </CardContent>
          </Card>
        </section>

        {completedOrder ? (
          <section>
            <Card className="border-emerald-700/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(243,251,247,0.98))]">
              <CardHeader className="space-y-3">
                <span className="inline-flex w-fit rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                  Order created
                </span>
                <CardTitle className="text-3xl tracking-[-0.04em]">
                  {completedOrder.id}
                </CardTitle>
                <CardDescription className="max-w-2xl text-sm leading-7">
                  Order berhasil dibuat dan disimpan di server-side store. Buka
                  dashboard untuk melihat histori order buyer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
                    <span className="text-sm text-muted-foreground">
                      Subtotal
                    </span>
                    <strong className="mt-2 block text-lg text-foreground">
                      {formatCurrency(completedOrder.subtotal)}
                    </strong>
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
                    <span className="text-sm text-muted-foreground">
                      Ongkir
                    </span>
                    <strong className="mt-2 block text-lg text-foreground">
                      {formatCurrency(completedOrder.shippingFee)}
                    </strong>
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <strong className="mt-2 block text-lg text-foreground">
                      {formatCurrency(completedOrder.total)}
                    </strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg" className="rounded-2xl">
                    <Link href="/dashboard">Lihat dashboard buyer</Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="rounded-2xl"
                  >
                    <Link href="/">Kembali ke katalog</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        ) : !hasHydrated ? (
          <section>
            <Card className="mx-auto max-w-3xl">
              <CardHeader>
                <CardTitle className="text-3xl tracking-[-0.04em]">
                  Memuat checkout...
                </CardTitle>
                <CardDescription className="text-sm leading-7">
                  Keranjang sedang disinkronkan dari perangkat ini sebelum
                  checkout dibuka.
                </CardDescription>
              </CardHeader>
            </Card>
          </section>
        ) : items.length === 0 ? (
          <section>
            <Card className="mx-auto max-w-3xl">
              <CardHeader>
                <CardTitle className="text-3xl tracking-[-0.04em]">
                  Keranjang checkout kosong
                </CardTitle>
                <CardDescription className="text-sm leading-7">
                  Tambahkan produk dari katalog atau detail produk, lalu kembali
                  ke route checkout ini.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-2xl">
                  <Link href="/">Buka katalog</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-2xl"
                >
                  <Link href="/cart">Lihat keranjang</Link>
                </Button>
              </CardContent>
            </Card>
          </section>
        ) : (
          <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_24rem] lg:items-start">
            <Card className="overflow-hidden">
              <CardHeader className="gap-4 border-b border-border/70 pb-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex rounded-full bg-primary/6 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Shipping
                    </span>
                    <CardTitle className="mt-4 text-3xl tracking-[-0.04em]">
                      Alamat dan catatan order
                    </CardTitle>
                    <CardDescription className="mt-2 max-w-2xl text-sm leading-7">
                      Buyer tetap login lewat session app. Di langkah ini kita
                      hanya validasi payload checkout sebelum order dibuat di
                      server.
                    </CardDescription>
                  </div>
                  <Button asChild variant="outline" className="rounded-2xl">
                    <Link href="/cart">Kembali ke keranjang</Link>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-6 pt-6">
                <Form {...form}>
                  <form
                    className="space-y-6"
                    onSubmit={form.handleSubmit(handleCheckout)}
                  >
                    <FormField
                      control={form.control}
                      name="shippingMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Metode pengiriman</FormLabel>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div
                              className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                                field.value === "delivery"
                                  ? "border-primary bg-primary/5"
                                  : "border-border hover:border-primary/50"
                              }`}
                              onClick={() => {
                                field.onChange("delivery");
                                setShippingMethod("delivery");
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                    field.value === "delivery"
                                      ? "border-primary bg-primary"
                                      : "border-muted-foreground"
                                  }`}
                                >
                                  {field.value === "delivery" && (
                                    <div className="h-2 w-2 rounded-full bg-background" />
                                  )}
                                </div>
                                <div>
                                  <strong className="block text-sm">
                                    Diantar ke rumah
                                  </strong>
                                  <span className="text-xs text-muted-foreground">
                                    Estimasi 2-3 hari kerja
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div
                              className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                                field.value === "pickup"
                                  ? "border-primary bg-primary/5"
                                  : "border-border hover:border-primary/50"
                              }`}
                              onClick={() => {
                                field.onChange("pickup");
                                setShippingMethod("pickup");
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                    field.value === "pickup"
                                      ? "border-primary bg-primary"
                                      : "border-muted-foreground"
                                  }`}
                                >
                                  {field.value === "pickup" && (
                                    <div className="h-2 w-2 rounded-full bg-background" />
                                  )}
                                </div>
                                <div>
                                  <strong className="block text-sm">
                                    Ambil di toko
                                  </strong>
                                  <span className="text-xs text-muted-foreground">
                                    SIap dalam 1x24 jam
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {shippingMethod === "delivery" ? (
                      <FormField
                        control={form.control}
                        name="deliveryAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Alamat pengiriman</FormLabel>
                            <FormControl>
                              <Textarea
                                rows={6}
                                placeholder="Nama penerima, nomor kontak, alamat lengkap"
                                className="min-h-40 rounded-2xl"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Sertakan nama penerima, email atau kontak, dan
                              alamat lengkap agar order bisa diverifikasi.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name="storePickupAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pilih titik pickup</FormLabel>
                            <div className="grid gap-3">
                              {STORE_LOCATIONS.map((location) => (
                                <div
                                  key={location.id}
                                  className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                                    field.value === location.id
                                      ? "border-primary bg-primary/5"
                                      : "border-border hover:border-primary/50"
                                  }`}
                                  onClick={() => field.onChange(location.id)}
                                >
                                  <div className="flex items-center gap-3">
                                    <div
                                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                        field.value === location.id
                                          ? "border-primary bg-primary"
                                          : "border-muted-foreground"
                                      }`}
                                    >
                                      {field.value === location.id && (
                                        <div className="h-2 w-2 rounded-full bg-background" />
                                      )}
                                    </div>
                                    <div>
                                      <strong className="block text-sm">
                                        {location.name}
                                      </strong>
                                      <span className="text-xs text-muted-foreground">
                                        {location.address}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Catatan untuk seller</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={4}
                              placeholder="Contoh: kirim sore hari, pakai packing ekstra."
                              className="rounded-2xl"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Opsional. Catatan akan ikut disimpan bersama order.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {error ? (
                      <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                        {error}
                      </div>
                    ) : null}

                    <Button
                      type="submit"
                      size="lg"
                      className="rounded-2xl"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting
                        ? "Memproses order..."
                        : "Bayar dan buat order"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <aside className="lg:sticky lg:top-6">
              <Card>
                <CardHeader className="gap-2">
                  <span className="inline-flex w-fit rounded-full bg-primary/6 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Summary
                  </span>
                  <CardTitle className="text-2xl tracking-[-0.04em]">
                    Ringkasan checkout
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-start justify-between gap-4 rounded-2xl border border-border/60 bg-background/80 px-4 py-3"
                      >
                        <div className="space-y-1">
                          <strong className="block text-sm text-foreground">
                            {item.product.name}
                          </strong>
                          <span className="text-sm text-muted-foreground">
                            {item.quantity} x item
                          </span>
                        </div>
                        <strong className="text-sm text-foreground">
                          {formatCurrency(item.product.price * item.quantity)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
                      <span>Subtotal ({totalItems} item)</span>
                      <strong className="text-foreground">
                        {formatCurrency(totalPrice)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
                      <span>Ongkir</span>
                      <strong className="text-foreground">
                        {formatCurrency(shippingFee)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3 text-base font-semibold text-foreground">
                      <span>Total</span>
                      <strong>{formatCurrency(grandTotal)}</strong>
                    </div>
                  </div>

                  <p className="text-sm leading-7 text-muted-foreground">
                    Ongkir gratis untuk subtotal mulai {formatCurrency(500_000)}
                    . Total akhir tetap dihitung ulang di server saat order
                    dibuat.
                  </p>
                </CardContent>
              </Card>
            </aside>
          </section>
        )}
      </main>
    </div>
  );
}
