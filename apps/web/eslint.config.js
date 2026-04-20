import { config as reactInternalConfig } from "@repo/eslint-config/react-internal";

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...reactInternalConfig,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/components", "@/components/*"],
              message:
                "Gunakan komponen dari feature owner di `src/features/*`, bukan folder global `src/components`.",
            },
            {
              group: ["@/context", "@/context/*"],
              message:
                "Simpan state di boundary feature yang jelas, misalnya `src/features/cart`.",
            },
            {
              group: ["@/hooks", "@/hooks/*"],
              message:
                "Taruh hook di feature owner atau package bersama, bukan di folder `src/hooks` yang generik.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/components", "@/components/*"],
              message:
                "Gunakan komponen dari feature owner di `src/features/*`, bukan folder global `src/components`.",
            },
            {
              group: ["@/context", "@/context/*"],
              message:
                "Simpan state di boundary feature yang jelas, misalnya `src/features/cart`.",
            },
            {
              group: ["@/hooks", "@/hooks/*"],
              message:
                "Taruh hook di feature owner atau package bersama, bukan di folder `src/hooks` yang generik.",
            },
            {
              group: ["@repo/identity-auth/server"],
              message:
                "Feature slice tidak boleh mengimpor capability auth server secara langsung. Konsumsi melalui route handler atau server composition di `src/app`.",
            },
          ],
        },
      ],
    },
  },
];
