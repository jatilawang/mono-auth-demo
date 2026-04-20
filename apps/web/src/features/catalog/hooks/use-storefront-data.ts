"use client";

import { useEffect, useState } from "react";

import type {
  Category,
  Merchant,
  Product,
} from "@/features/catalog/data/catalog-fixtures";

type StorefrontPayload = {
  categories: Category[];
  merchants: Merchant[];
  products: Product[];
};

type StorefrontState =
  | {
      error: string;
      ready: false;
    }
  | ({
      error: "";
      ready: true;
    } & StorefrontPayload);

const initialState: StorefrontState = {
  error: "",
  ready: false,
};

export const useStorefrontData = () => {
  const [state, setState] = useState<StorefrontState>(initialState);

  useEffect(() => {
    let active = true;

    const loadStorefront = async () => {
      try {
        const response = await fetch("/api/storefront", {
          cache: "no-store",
        });
        const payload = (await response.json()) as Partial<StorefrontPayload> & {
          message?: string;
        };

        if (
          !response.ok ||
          !Array.isArray(payload.categories) ||
          !Array.isArray(payload.merchants) ||
          !Array.isArray(payload.products)
        ) {
          throw new Error(
            payload.message ?? "Gagal memuat katalog DesaDigital.",
          );
        }

        if (!active) {
          return;
        }

        setState({
          categories: payload.categories,
          error: "",
          merchants: payload.merchants,
          products: payload.products,
          ready: true,
        });
      } catch (error) {
        if (!active) {
          return;
        }

        setState({
          error:
            error instanceof Error
              ? error.message
              : "Gagal memuat katalog DesaDigital.",
          ready: false,
        });
      }
    };

    void loadStorefront();

    return () => {
      active = false;
    };
  }, []);

  return state;
};
