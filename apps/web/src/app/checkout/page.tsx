"use client";

import { useProtectedSession } from "@/features/auth/hooks/use-session";

import { CheckoutPageContent } from "./checkout-client";

export default function CheckoutPage() {
  const { loading, session } = useProtectedSession();

  if (loading || !session) {
    return null;
  }

  return (
    <CheckoutPageContent
      customer={{
        email: session.user.email ?? "",
        name:
          session.user.name ??
          session.user.preferredUsername ??
          "Buyer Mono Commerce",
      }}
    />
  );
}
