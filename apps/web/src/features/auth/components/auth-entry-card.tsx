"use client";

import Link from "next/link";
import { useEffect } from "react";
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
import { Input } from "@/features/experience-ui/components/input";
import {
  authFlowSchema,
  normalizeReturnTo,
  type AuthFlowValues,
} from "@/features/auth/lib/return-to";
import { useAuthFlowStore } from "@/features/auth/store/auth-flow-store";
import { cn } from "@/features/experience-ui/lib/utils";

type AuthMode = "login" | "register";

const flowTargets = ["/dashboard", "/checkout", "/profile", "/buka-toko"] as const;

const contentByMode = {
  login: {
    eyebrow: "Auth gateway",
    title: "Masuk lewat alur OIDC yang benar",
    description:
      "Form ini hanya memvalidasi tujuan redirect di aplikasi. Kredensial tetap diisi langsung di Keycloak, lalu callback kembali ke web server untuk membentuk session buyer yang aman.",
    submitLabel: "Lanjut login produksi",
    secondaryHref: "/register",
    secondaryLabel: "Belum punya akun? Daftar",
    footerLinks: [
      { href: "/", label: "Kembali ke landing" },
      { href: "/checkout", label: "Uji checkout protected" },
    ],
    highlights: [
      "PKCE S256, state, dan nonce tervalidasi penuh di server.",
      "Browser hanya menyimpan cookie session `httpOnly`.",
      "Return path bisa diarahkan ke dashboard, checkout, atau page internal lain.",
      "Warga bisa login lalu langsung diarahkan ke halaman buka toko.",
    ],
  },
  register: {
    eyebrow: "Self registration",
    title: "Daftar akun lewat identity provider yang asli",
    description:
      "Registrasi tetap berlangsung di Keycloak. Dari aplikasi ini kita hanya menentukan target page internal setelah pendaftaran berhasil dan session buyer selesai dibuat.",
    submitLabel: "Buka registrasi produksi",
    secondaryHref: "/login",
    secondaryLabel: "Sudah punya akun? Masuk",
    footerLinks: [
      { href: "/", label: "Kembali ke landing" },
      { href: "/checkout", label: "Masuk ke checkout flow" },
    ],
    highlights: [
      "Form registrasi tetap berasal dari identity provider, bukan mock UI lokal.",
      "Session terenkripsi tetap dibentuk di route callback server-side.",
      "Tujuan setelah registrasi bisa disetel tanpa membuka redirect eksternal.",
      "Use case register lalu buka toko warga bisa dimulai dari return path `/buka-toko`.",
    ],
  },
} as const;

export function AuthEntryCard({
  mode,
  initialReturnTo,
}: {
  mode: AuthMode;
  initialReturnTo: string;
}) {
  const { preferredReturnTo, setPreferredReturnTo } = useAuthFlowStore();
  const content = contentByMode[mode];

  const form = useForm<AuthFlowValues>({
    resolver: zodResolver(authFlowSchema),
    defaultValues: {
      returnTo: normalizeReturnTo(initialReturnTo),
    },
  });

  useEffect(() => {
    const nextValue = normalizeReturnTo(initialReturnTo ?? preferredReturnTo);

    if (form.getValues("returnTo") !== nextValue) {
      form.reset({ returnTo: nextValue });
    }
  }, [form, initialReturnTo, preferredReturnTo]);

  const currentReturnTo = form.watch("returnTo");

  function handleSubmit(values: AuthFlowValues) {
    const returnTo = normalizeReturnTo(values.returnTo);
    const params = new URLSearchParams({ returnTo });

    setPreferredReturnTo(returnTo);
    window.location.assign(`/api/auth/${mode}?${params.toString()}`);
  }

  function applyPreset(value: string) {
    form.setValue("returnTo", value, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  }

  return (
    <div className="min-h-svh bg-[radial-gradient(circle_at_top,rgba(245,206,143,0.4),transparent_28%),linear-gradient(180deg,#0c2137_0%,#114b46_100%)] px-6 py-8 text-[var(--primary-foreground)] md:px-10">
      <main className="mx-auto grid w-full max-w-6xl gap-6 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,30rem)] lg:items-center">
        <section className="space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-primary-foreground md:text-3xl"
          >
            <span>🛒</span>
            <span>Mono Commerce Flow</span>
          </Link>

          <div className="max-w-2xl space-y-4">
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white/75">
              {content.eyebrow}
            </span>
            <h1 className="text-4xl font-semibold tracking-[-0.05em] text-white md:text-6xl">
              {content.title}
            </h1>
            <p className="max-w-xl text-base leading-8 text-white/74 md:text-lg">
              {content.description}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {content.highlights.map((highlight) => (
              <div
                key={highlight}
                className="rounded-3xl border border-white/12 bg-white/10 p-4 text-sm leading-7 text-white/80 backdrop-blur-sm"
              >
                {highlight}
              </div>
            ))}
          </div>
        </section>

        <Card className="border-white/12 bg-[rgba(255,252,246,0.96)] text-foreground shadow-[0_24px_60px_rgba(12,33,55,0.22)] backdrop-blur">
          <CardHeader className="space-y-3">
            <div className="inline-flex w-fit rounded-full bg-primary/6 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {content.eyebrow}
            </div>
            <CardTitle className="text-3xl tracking-[-0.04em]">
              Atur redirect internal
            </CardTitle>
            <CardDescription className="text-sm leading-7">
              Isi target page lokal yang akan dibuka setelah flow{" "}
              {mode === "login" ? "login" : "registrasi"} berhasil.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <Form {...form}>
              <form
                className="space-y-5"
                onSubmit={form.handleSubmit(handleSubmit)}
              >
                <FormField
                  control={form.control}
                  name="returnTo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Return path</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="/dashboard"
                          autoComplete="off"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Gunakan path lokal seperti `/dashboard`, `/checkout`,
                        `/profile`, atau `/buka-toko`.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-3">
                  <p className="text-sm font-medium text-foreground/80">
                    Quick target
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {flowTargets.map((target) => (
                      <Button
                        key={target}
                        type="button"
                        variant={
                          currentReturnTo === target ? "default" : "secondary"
                        }
                        size="sm"
                        className={cn(
                          "rounded-full",
                          currentReturnTo === target &&
                            "shadow-[0_14px_32px_rgba(16,33,56,0.22)]",
                        )}
                        onClick={() => applyPreset(target)}
                      >
                        {target}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <Button type="submit" size="lg" className="rounded-2xl">
                    {content.submitLabel}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="rounded-2xl"
                    asChild
                  >
                    <Link href={content.secondaryHref}>
                      {content.secondaryLabel}
                    </Link>
                  </Button>
                </div>
              </form>
            </Form>

            <div className="rounded-3xl border border-border/70 bg-background/75 p-4">
              <p className="text-sm font-medium text-foreground">
                Preview redirect
              </p>
              <p className="mt-2 break-all font-mono text-sm text-muted-foreground">
                /api/auth/{mode}?returnTo=
                {encodeURIComponent(normalizeReturnTo(currentReturnTo))}
              </p>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
              {content.footerLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="underline-offset-4 hover:text-foreground hover:underline"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
