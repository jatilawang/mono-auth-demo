import {
  listAllMerchants,
  listAllProducts,
  listCatalogCategories,
} from "@/features/catalog/server/storefront";
import { createRequestContext } from "@/features/observability/server/http";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/storefront");
  const [categories, merchants, products] = await Promise.all([
    listCatalogCategories(),
    listAllMerchants(),
    listAllProducts(),
  ]);

  return ctx.json(
    {
      categories,
      merchants,
      products,
    },
    { status: 200 },
    { catalog: "loaded" },
  );
};
