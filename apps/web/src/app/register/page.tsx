"use client";

import { AuthEntryCard } from "@/features/auth/components/auth-entry-card";
import { normalizeReturnTo } from "@/features/auth/lib/return-to";
import { useSearchParams } from "react-router-dom";

export default function RegisterPage() {
  const [searchParams] = useSearchParams();

  return (
    <AuthEntryCard
      mode="register"
      initialReturnTo={normalizeReturnTo(searchParams.get("returnTo"))}
    />
  );
}
