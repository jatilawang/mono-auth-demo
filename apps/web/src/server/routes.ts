import * as authCallbackRoute from "@/app/api/auth/callback/route";
import * as authLoginRoute from "@/app/api/auth/login/route";
import * as authLogoutRoute from "@/app/api/auth/logout/route";
import * as authRegisterRoute from "@/app/api/auth/register/route";
import * as assetRoute from "@/app/api/assets/[...assetPath]/route";
import * as dashboardRoute from "@/app/api/dashboard/route";
import * as merchantApplicationsRoute from "@/app/api/merchant-applications/route";
import * as merchantCategoriesRoute from "@/app/api/merchant-categories/route";
import * as merchantCategorySuggestionReviewRoute from "@/app/api/merchant-category-suggestions/[suggestionId]/review/route";
import * as merchantCategorySuggestionsRoute from "@/app/api/merchant-category-suggestions/route";
import * as myStoreAssetsRoute from "@/app/api/my-store/assets/route";
import * as myStoreProductsRoute from "@/app/api/my-store/products/route";
import * as myStoreRoute from "@/app/api/my-store/route";
import * as checkoutRoute from "@/app/api/orders/checkout/route";
import * as sessionRoute from "@/app/api/session/route";
import * as storefrontRoute from "@/app/api/storefront/route";

const methodNotAllowed = () =>
  Response.json(
    {
      error: "method_not_allowed",
      message: "Method request tidak diizinkan.",
    },
    { status: 405 },
  );

export const handleApiRequest = async (request: Request) => {
  const { pathname } = new URL(request.url);

  if (pathname === "/api/auth/login") {
    return request.method === "GET"
      ? authLoginRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/auth/callback") {
    return request.method === "GET"
      ? authCallbackRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/auth/logout") {
    return request.method === "GET"
      ? authLogoutRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/auth/register") {
    return request.method === "GET"
      ? authRegisterRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/session") {
    return request.method === "GET"
      ? sessionRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/dashboard") {
    return request.method === "GET"
      ? dashboardRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/storefront") {
    return request.method === "GET"
      ? storefrontRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/my-store") {
    if (request.method === "GET") {
      return myStoreRoute.GET(request);
    }

    if (request.method === "POST") {
      return myStoreRoute.POST(request);
    }

    return methodNotAllowed();
  }

  if (pathname === "/api/my-store/assets") {
    return request.method === "POST"
      ? myStoreAssetsRoute.POST(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/my-store/products") {
    return request.method === "POST"
      ? myStoreProductsRoute.POST(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/orders/checkout") {
    return request.method === "POST"
      ? checkoutRoute.POST(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/merchant-categories") {
    return request.method === "GET"
      ? merchantCategoriesRoute.GET(request)
      : methodNotAllowed();
  }

  if (pathname === "/api/merchant-applications") {
    if (request.method === "GET") {
      return merchantApplicationsRoute.GET(request);
    }

    if (request.method === "POST") {
      return merchantApplicationsRoute.POST(request);
    }

    return methodNotAllowed();
  }

  if (pathname === "/api/merchant-category-suggestions") {
    if (request.method === "GET") {
      return merchantCategorySuggestionsRoute.GET(request);
    }

    if (request.method === "POST") {
      return merchantCategorySuggestionsRoute.POST(request);
    }

    return methodNotAllowed();
  }

  const assetMatch = pathname.match(/^\/api\/assets\/(.+)$/);

  if (assetMatch) {
    return request.method === "GET"
      ? assetRoute.GET(request, {
          params: Promise.resolve({
            assetPath: assetMatch[1]?.split("/").filter(Boolean) ?? [],
          }),
        })
      : methodNotAllowed();
  }

  const reviewMatch = pathname.match(
    /^\/api\/merchant-category-suggestions\/([^/]+)\/review$/,
  );

  if (reviewMatch) {
    return request.method === "PATCH"
      ? merchantCategorySuggestionReviewRoute.PATCH(request, {
          params: Promise.resolve({ suggestionId: reviewMatch[1] ?? "" }),
        })
      : methodNotAllowed();
  }

  return Response.json(
    {
      error: "not_found",
      message: "Route API tidak ditemukan.",
    },
    { status: 404 },
  );
};
