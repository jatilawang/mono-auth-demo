"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useProtectedSession } from "@/features/auth/hooks/use-session";
import { MerchantOperationsConsole } from "@/features/merchant-operations-console/components/merchant-operations-console";

import styles from "./page.module.css";

export default function MerchantOpsDashboardPage() {
  const navigate = useNavigate();
  const { isMerchantOpsReviewer, loading, session } = useProtectedSession();

  useEffect(() => {
    if (loading || !session || isMerchantOpsReviewer) {
      return;
    }

    navigate("/dashboard?authzError=merchant-ops-forbidden", {
      replace: true,
    });
  }, [isMerchantOpsReviewer, loading, navigate, session]);

  if (loading || !session || !isMerchantOpsReviewer) {
    return null;
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <section className={styles.topbar}>
          <div>
            <p>Merchant Operations Workspace</p>
            <h1>Review pengajuan merchant dan kategori</h1>
          </div>
          <div className={styles.actions}>
            <Link href="/dashboard" className={styles.secondary}>
              Kembali ke Dashboard
            </Link>
            <a href="/api/auth/logout" className={styles.primary}>
              Logout
            </a>
          </div>
        </section>

        <MerchantOperationsConsole />
      </div>
    </div>
  );
}
