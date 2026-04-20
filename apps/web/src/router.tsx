import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";

import BukaTokoPage from "@/app/buka-toko/page";
import CartPage from "@/app/cart/page";
import CategoriesPage from "@/app/categories/page";
import CategoryPage from "@/app/category/[slug]/page";
import CheckoutPage from "@/app/checkout/page";
import DashboardMerchantOpsPage from "@/app/dashboard/merchant-ops/page";
import DashboardPage from "@/app/dashboard/page";
import LoginPage from "@/app/login/page";
import MerchantPage from "@/app/merchant/[slug]/page";
import MerchantsPage from "@/app/merchants/page";
import HomePage from "@/app/page";
import ProductPage from "@/app/product/[slug]/page";
import ProfilePage from "@/app/profile/page";
import RegisterPage from "@/app/register/page";
import SearchPage from "@/app/search/page";
import WishlistPage from "@/app/wishlist/page";

const ScrollToTop = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [location.pathname, location.search]);

  return null;
};

const AppRoutes = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/buka-toko" element={<BukaTokoPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/categories" element={<CategoriesPage />} />
      <Route path="/category/:slug" element={<CategoryPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route
        path="/dashboard/merchant-ops"
        element={<DashboardMerchantOpsPage />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/merchant/:slug" element={<MerchantPage />} />
      <Route path="/merchants" element={<MerchantsPage />} />
      <Route path="/product/:slug" element={<ProductPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/wishlist" element={<WishlistPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>
);

export const AppRouter = () => (
  <BrowserRouter>
    <AppRoutes />
  </BrowserRouter>
);
