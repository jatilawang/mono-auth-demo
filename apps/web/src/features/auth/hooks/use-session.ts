"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

type SessionUser = {
  email?: string;
  emailVerified?: boolean;
  name?: string;
  preferredUsername?: string;
  roles: string[];
  sub: string;
};

type AuthSession = {
  expiresAt: number;
  idToken?: string;
  user: SessionUser;
};

type SessionPayload = {
  isMerchantOpsReviewer: boolean;
  session: AuthSession | null;
};

type SessionState = {
  error: string;
  isMerchantOpsReviewer: boolean;
  loading: boolean;
  session: AuthSession | null;
};

const initialState: SessionState = {
  error: "",
  isMerchantOpsReviewer: false,
  loading: true,
  session: null,
};

export const useSession = () => {
  const [state, setState] = useState<SessionState>(initialState);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
        });
        const payload = (await response.json()) as Partial<SessionPayload> & {
          message?: string;
        };

        if (!response.ok) {
          throw new Error(payload.message ?? "Gagal memuat session user.");
        }

        if (!active) {
          return;
        }

        setState({
          error: "",
          isMerchantOpsReviewer: Boolean(payload.isMerchantOpsReviewer),
          loading: false,
          session: payload.session ?? null,
        });
      } catch (error) {
        if (!active) {
          return;
        }

        setState({
          error:
            error instanceof Error
              ? error.message
              : "Gagal memuat session user.",
          isMerchantOpsReviewer: false,
          loading: false,
          session: null,
        });
      }
    };

    void loadSession();

    return () => {
      active = false;
    };
  }, []);

  return state;
};

export const useProtectedSession = () => {
  const location = useLocation();
  const state = useSession();
  const returnTo = useMemo(
    () => `${location.pathname}${location.search}${location.hash}`,
    [location.hash, location.pathname, location.search],
  );

  useEffect(() => {
    if (state.loading || state.session) {
      return;
    }

    const params = new URLSearchParams({
      returnTo,
    });

    window.location.assign(`/api/auth/login?${params.toString()}`);
  }, [returnTo, state.loading, state.session]);

  return {
    ...state,
    returnTo,
  };
};
