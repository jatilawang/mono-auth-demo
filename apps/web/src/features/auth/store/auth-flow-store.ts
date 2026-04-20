"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_RETURN_TO, normalizeReturnTo } from "@/features/auth/lib/return-to";

interface AuthFlowState {
  preferredReturnTo: string;
  setPreferredReturnTo: (value: string) => void;
}

export const useAuthFlowStore = create<AuthFlowState>()(
  persist(
    (set) => ({
      preferredReturnTo: DEFAULT_RETURN_TO,
      setPreferredReturnTo: (value) =>
        set({ preferredReturnTo: normalizeReturnTo(value) }),
    }),
    {
      name: "auth-flow-preferences",
      partialize: (state) => ({
        preferredReturnTo: state.preferredReturnTo,
      }),
    },
  ),
);
