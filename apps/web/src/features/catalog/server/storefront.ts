import { randomUUID } from "node:crypto";

import {
  categories,
  merchants as fixtureMerchants,
  products as fixtureProducts,
  type Category,
  type Merchant,
  type Product,
} from "@/features/catalog/data/catalog-fixtures";
import {
  createSeedIllustrationDataUrl,
  createSeedLogoDataUrl,
} from "@/features/catalog/lib/seed-assets";

import { getStorefrontPool, storefrontTableName } from "./storefront-db";
import { runStorefrontMigrations } from "./storefront-migrations";

type UserStoreRecord = {
  createdAt: string;
  description: string;
  id: string;
  location: string;
  logo: string;
  name: string;
  ownerSub: string;
  slug: string;
};

type UserProductRecord = {
  category: string;
  categoryId: string;
  createdAt: string;
  description: string;
  id: string;
  image: string;
  images: string[];
  merchantId: string;
  name: string;
  originalPrice?: number;
  price: number;
  slug: string;
  stock: number;
};

type OwnerIdentity = {
  ownerName?: string;
  ownerSub: string;
};

type CreateStoreInput = {
  description: string;
  location: string;
  logo?: string;
  name: string;
};

type CreateProductInput = {
  categoryId: string;
  description: string;
  image?: string;
  name: string;
  originalPrice?: number;
  price: number;
  stock: number;
};

const DEFAULT_STORE_LOGO = createSeedLogoDataUrl({
  accent: "#15803d",
  label: "Toko",
});
const DEFAULT_PRODUCT_IMAGE = createSeedIllustrationDataUrl({
  accent: "#15803d",
  badge: "Produk Lokal",
  emoji: "🛍️",
  title: "Produk Unggulan",
});

const normalizeSlug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const buildUniqueSlug = (seed: string, existingSlugs: string[]) => {
  const baseSlug = normalizeSlug(seed) || "item";
  const taken = new Set(existingSlugs);

  if (!taken.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  let nextSlug = `${baseSlug}-${suffix}`;
  while (taken.has(nextSlug)) {
    suffix += 1;
    nextSlug = `${baseSlug}-${suffix}`;
  }

  return nextSlug;
};

const countProductsForMerchant = (
  merchantId: string,
  userProducts: UserProductRecord[],
) =>
  fixtureProducts.filter((product) => product.merchant.id === merchantId).length +
  userProducts.filter((product) => product.merchantId === merchantId).length;

const buildPublicMerchant = (
  store: UserStoreRecord,
  userProducts: UserProductRecord[],
): Merchant => ({
  description: store.description,
  id: store.id,
  joinedDate: store.createdAt.slice(0, 10),
  location: store.location,
  logo: store.logo,
  name: store.name,
  productCount: countProductsForMerchant(store.id, userProducts),
  rating: 5,
  slug: store.slug,
});

const buildPublicProduct = (
  product: UserProductRecord,
  merchant: Merchant,
): Product => ({
  category: product.category,
  categoryId: product.categoryId,
  description: product.description,
  id: product.id,
  image: product.image,
  images: product.images,
  merchant: {
    id: merchant.id,
    location: merchant.location,
    name: merchant.name,
    rating: merchant.rating,
  },
  name: product.name,
  originalPrice: product.originalPrice,
  price: product.price,
  rating: 5,
  reviewCount: 0,
  slug: product.slug,
  sold: 0,
  stock: product.stock,
});

const ensureStorefrontReady = async () => {
  await runStorefrontMigrations();
};

const normalizeImageList = (value: unknown, fallback: string) => {
  const images = Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];

  return images.length > 0 ? images : [fallback];
};

const mapStoreRow = (row: {
  created_at: Date | string;
  description: string;
  id: string;
  location: string;
  logo: string;
  name: string;
  owner_sub: string;
  slug: string;
}): UserStoreRecord => ({
  createdAt: new Date(row.created_at).toISOString(),
  description: row.description,
  id: row.id,
  location: row.location,
  logo: row.logo,
  name: row.name,
  ownerSub: row.owner_sub,
  slug: row.slug,
});

const mapProductRow = (row: {
  category: string;
  category_id: string;
  created_at: Date | string;
  description: string;
  id: string;
  image: string;
  images: unknown;
  merchant_id: string;
  name: string;
  original_price: number | string | null;
  price: number | string;
  slug: string;
  stock: number | string;
}): UserProductRecord => ({
  category: row.category,
  categoryId: row.category_id,
  createdAt: new Date(row.created_at).toISOString(),
  description: row.description,
  id: row.id,
  image: row.image,
  images: normalizeImageList(row.images, row.image),
  merchantId: row.merchant_id,
  name: row.name,
  originalPrice:
    row.original_price === null ? undefined : Number(row.original_price),
  price: Number(row.price),
  slug: row.slug,
  stock: Number(row.stock),
});

const listUserStores = async () => {
  await ensureStorefrontReady();
  const { rows } = await getStorefrontPool().query<{
    created_at: Date | string;
    description: string;
    id: string;
    location: string;
    logo: string;
    name: string;
    owner_sub: string;
    slug: string;
  }>(
    `
      SELECT
        id,
        owner_sub,
        name,
        slug,
        description,
        location,
        logo,
        created_at
      FROM ${storefrontTableName("stores")}
      ORDER BY created_at ASC
    `,
  );

  return rows.map((row) => mapStoreRow(row));
};

const listUserProducts = async () => {
  await ensureStorefrontReady();
  const { rows } = await getStorefrontPool().query<{
    category: string;
    category_id: string;
    created_at: Date | string;
    description: string;
    id: string;
    image: string;
    images: unknown;
    merchant_id: string;
    name: string;
    original_price: number | string | null;
    price: number | string;
    slug: string;
    stock: number | string;
  }>(
    `
      SELECT
        id,
        merchant_id,
        category_id,
        category,
        name,
        slug,
        description,
        image,
        images,
        price,
        original_price,
        stock,
        created_at
      FROM ${storefrontTableName("products")}
      ORDER BY created_at ASC
    `,
  );

  return rows.map((row) => mapProductRow(row));
};

const getPublicMerchantsFromData = (
  stores: UserStoreRecord[],
  products: UserProductRecord[],
) => stores.map((store) => buildPublicMerchant(store, products));

const getPublicProductsFromData = (
  stores: UserStoreRecord[],
  products: UserProductRecord[],
) => {
  const publicMerchants = new Map(
    getPublicMerchantsFromData(stores, products).map((merchant) => [
      merchant.id,
      merchant,
    ]),
  );

  return products.flatMap((product) => {
    const merchant = publicMerchants.get(product.merchantId);
    return merchant ? [buildPublicProduct(product, merchant)] : [];
  });
};

export const listCatalogCategories = async (): Promise<Category[]> => categories;

export const listAllMerchants = async (): Promise<Merchant[]> => {
  const [stores, products] = await Promise.all([listUserStores(), listUserProducts()]);
  return [...fixtureMerchants, ...getPublicMerchantsFromData(stores, products)];
};

export const listAllProducts = async (): Promise<Product[]> => {
  const [stores, products] = await Promise.all([listUserStores(), listUserProducts()]);
  return [...fixtureProducts, ...getPublicProductsFromData(stores, products)];
};

export const getMerchantBySlug = async (slug: string) => {
  const merchants = await listAllMerchants();
  return merchants.find((merchant) => merchant.slug === slug) ?? null;
};

export const getProductBySlug = async (slug: string) => {
  const products = await listAllProducts();
  return products.find((product) => product.slug === slug) ?? null;
};

export const getProductById = async (id: string) => {
  const products = await listAllProducts();
  return products.find((product) => product.id === id) ?? null;
};

export const getProductsForMerchant = async (merchantId: string) => {
  const products = await listAllProducts();
  return products.filter((product) => product.merchant.id === merchantId);
};

export const getProductsForCategory = async (categoryId: string) => {
  const products = await listAllProducts();
  return products.filter((product) => product.categoryId === categoryId);
};

export const getOwnedStore = async (ownerSub: string) => {
  const stores = await listUserStores();
  return stores.find((store) => store.ownerSub === ownerSub) ?? null;
};

export const getOwnedStoreDashboard = async (ownerSub: string) => {
  const [stores, products] = await Promise.all([listUserStores(), listUserProducts()]);
  const store = stores.find((candidate) => candidate.ownerSub === ownerSub);

  if (!store) {
    return null;
  }

  const merchant = buildPublicMerchant(store, products);
  const ownedProducts = products
    .filter((product) => product.merchantId === store.id)
    .map((product) => buildPublicProduct(product, merchant));

  return {
    merchant,
    products: ownedProducts,
    store,
  };
};

export const createStoreForOwner = async (
  owner: OwnerIdentity,
  input: CreateStoreInput,
) => {
  await ensureStorefrontReady();
  const client = await getStorefrontPool().connect();

  try {
    await client.query("BEGIN");

    const existingStoreResult = await client.query<{
      created_at: Date | string;
      description: string;
      id: string;
      location: string;
      logo: string;
      name: string;
      owner_sub: string;
      slug: string;
    }>(
      `
        SELECT
          id,
          owner_sub,
          name,
          slug,
          description,
          location,
          logo,
          created_at
        FROM ${storefrontTableName("stores")}
        WHERE owner_sub = $1
        LIMIT 1
      `,
      [owner.ownerSub],
    );
    const existingStoreRow = existingStoreResult.rows[0];

    if (existingStoreRow) {
      const existingStore = mapStoreRow(existingStoreRow);
      const ownedProductsResult = await client.query<{
        category: string;
        category_id: string;
        created_at: Date | string;
        description: string;
        id: string;
        image: string;
        images: unknown;
        merchant_id: string;
        name: string;
        original_price: number | string | null;
        price: number | string;
        slug: string;
        stock: number | string;
      }>(
        `
          SELECT
            id,
            merchant_id,
            category_id,
            category,
            name,
            slug,
            description,
            image,
            images,
            price,
            original_price,
            stock,
            created_at
          FROM ${storefrontTableName("products")}
          WHERE merchant_id = $1
          ORDER BY created_at ASC
        `,
        [existingStore.id],
      );
      const ownedProducts = ownedProductsResult.rows.map((row) => mapProductRow(row));
      const merchant = buildPublicMerchant(existingStore, ownedProducts);

      await client.query("ROLLBACK");

      return {
        error: "store_exists" as const,
        merchant,
        products: ownedProducts.map((product) => buildPublicProduct(product, merchant)),
        store: existingStore,
      };
    }

    const existingSlugsResult = await client.query<{ slug: string }>(
      `SELECT slug FROM ${storefrontTableName("stores")}`,
    );
    const allMerchantSlugs = [
      ...fixtureMerchants.map((merchant) => merchant.slug),
      ...existingSlugsResult.rows.map((row) => row.slug),
    ];
    const now = new Date().toISOString();
    const store: UserStoreRecord = {
      createdAt: now,
      description: input.description.trim(),
      id: `merchant-${randomUUID()}`,
      location: input.location.trim(),
      logo:
        input.logo?.trim() ||
        createSeedLogoDataUrl({
          accent: "#15803d",
          label: input.name.trim() || owner.ownerName || "Toko",
        }),
      name: input.name.trim(),
      ownerSub: owner.ownerSub,
      slug: buildUniqueSlug(input.name, allMerchantSlugs),
    };

    await client.query(
      `
        INSERT INTO ${storefrontTableName("stores")} (
          id,
          owner_sub,
          name,
          slug,
          description,
          location,
          logo,
          created_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
      [
        store.id,
        store.ownerSub,
        store.name,
        store.slug,
        store.description,
        store.location,
        store.logo,
        store.createdAt,
      ],
    );

    await client.query("COMMIT");

    return {
      merchant: buildPublicMerchant(store, []),
      products: [] as Product[],
      store,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};

export const createProductForOwner = async (
  ownerSub: string,
  input: CreateProductInput,
) => {
  await ensureStorefrontReady();
  const client = await getStorefrontPool().connect();

  try {
    await client.query("BEGIN");

    const storeResult = await client.query<{
      created_at: Date | string;
      description: string;
      id: string;
      location: string;
      logo: string;
      name: string;
      owner_sub: string;
      slug: string;
    }>(
      `
        SELECT
          id,
          owner_sub,
          name,
          slug,
          description,
          location,
          logo,
          created_at
        FROM ${storefrontTableName("stores")}
        WHERE owner_sub = $1
        LIMIT 1
      `,
      [ownerSub],
    );
    const storeRow = storeResult.rows[0];

    if (!storeRow) {
      await client.query("ROLLBACK");
      return {
        error: "store_not_found" as const,
      };
    }

    const category = categories.find(
      (candidate) => candidate.id === input.categoryId,
    );

    if (!category) {
      await client.query("ROLLBACK");
      return {
        error: "category_not_found" as const,
      };
    }

    const productSlugResult = await client.query<{ slug: string }>(
      `SELECT slug FROM ${storefrontTableName("products")}`,
    );
    const allProductSlugs = [
      ...fixtureProducts.map((product) => product.slug),
      ...productSlugResult.rows.map((row) => row.slug),
    ];
    const image = input.image?.trim() || DEFAULT_PRODUCT_IMAGE;
    const product: UserProductRecord = {
      category: category.name,
      categoryId: category.id,
      createdAt: new Date().toISOString(),
      description: input.description.trim(),
      id: `product-${randomUUID()}`,
      image,
      images: [image],
      merchantId: storeRow.id,
      name: input.name.trim(),
      originalPrice: input.originalPrice,
      price: input.price,
      slug: buildUniqueSlug(input.name, allProductSlugs),
      stock: input.stock,
    };

    await client.query(
      `
        INSERT INTO ${storefrontTableName("products")} (
          id,
          merchant_id,
          category_id,
          category,
          name,
          slug,
          description,
          image,
          images,
          price,
          original_price,
          stock,
          created_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, $13)
      `,
      [
        product.id,
        product.merchantId,
        product.categoryId,
        product.category,
        product.name,
        product.slug,
        product.description,
        product.image,
        JSON.stringify(product.images),
        product.price,
        product.originalPrice ?? null,
        product.stock,
        product.createdAt,
      ],
    );

    const ownedProductsResult = await client.query<{
      category: string;
      category_id: string;
      created_at: Date | string;
      description: string;
      id: string;
      image: string;
      images: unknown;
      merchant_id: string;
      name: string;
      original_price: number | string | null;
      price: number | string;
      slug: string;
      stock: number | string;
    }>(
      `
        SELECT
          id,
          merchant_id,
          category_id,
          category,
          name,
          slug,
          description,
          image,
          images,
          price,
          original_price,
          stock,
          created_at
        FROM ${storefrontTableName("products")}
        WHERE merchant_id = $1
        ORDER BY created_at ASC
      `,
      [product.merchantId],
    );
    const ownedProducts = ownedProductsResult.rows.map((row) => mapProductRow(row));
    const store = mapStoreRow(storeRow);
    const merchant = buildPublicMerchant(store, ownedProducts);

    await client.query("COMMIT");

    return {
      merchant,
      product: buildPublicProduct(product, merchant),
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};

export type {
  Category,
  CreateProductInput,
  CreateStoreInput,
  Merchant,
  Product,
  UserStoreRecord,
};

export {
  DEFAULT_PRODUCT_IMAGE,
  DEFAULT_STORE_LOGO,
};
