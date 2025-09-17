"use client";

import { useEffect, useState } from "react";
import { Home, ShoppingCart, ChevronLeft, Package, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getAllCartsCountAction } from "@/lib/cart-actions";

export function FloatingNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [cartCount, setCartCount] = useState(0);
  const [showBackButton, setShowBackButton] = useState(false);

  const isActive = (path: string) => {
    if (path === "/" && pathname === "/") return true;
    if (path !== "/" && pathname.startsWith(path)) return true;
    return false;
  };

  // Check if we're in a shop or shop product page
  const isInShop = pathname.startsWith("/s/");
  const shopSlugMatch = pathname.match(/^\/s\/([^\/]+)/);
  const shopSlug = shopSlugMatch ? shopSlugMatch[1] : null;
  const isInShopProduct = pathname.match(/^\/s\/[^\/]+\/products\//);

  const getCartPath = () => {
    return `/cart`;
  };

  const handleBackClick = () => {
    router.back();
  };

  const getHomeLink = () => {
    if (isInShopProduct && shopSlug) {
      return `/s/${shopSlug}`;
    }
    return "/";
  };

  // Update back button visibility after hydration
  useEffect(() => {
    setShowBackButton(pathname !== "/" && pathname !== "/order-confirmation");
  }, [pathname]);

  // Refresh cart count when navigating to order confirmation (cart is cleared)
  useEffect(() => {
    if (pathname === "/order-confirmation") {
      setCartCount(0);
    }
  }, [pathname]);

  // Load total cart count from all shops
  useEffect(() => {
    async function loadCartCount() {
      try {
        const result = await getAllCartsCountAction();
        setCartCount(result.totalItems);
      } catch (error) {
        console.error("Failed to load cart count:", error);
        setCartCount(0);
      }
    }

    loadCartCount();
  }, []);

  // Listen for cart updates
  useEffect(() => {
    const handleCartUpdate = () => {
      // Refresh cart count when any cart is updated
      getAllCartsCountAction()
        .then((result) => {
          setCartCount(result.totalItems);
        })
        .catch(() => {
          setCartCount(0);
        });
    };

    window.addEventListener("cartUpdated", handleCartUpdate);
    return () => window.removeEventListener("cartUpdated", handleCartUpdate);
  }, []);

  if (
    pathname === "/signin" ||
    pathname === "/signup" ||
    pathname.includes("/checkout")
  )
    return null;

  return (
    <>
      {showBackButton && (
        <button
          onClick={handleBackClick}
          className="fixed bottom-8.5 left-1/4 bg-white rounded-full shadow h-9 w-9 flex items-center justify-center mr-4 transform -translate-x-1/2 z-50 hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft className="text-gray-500 h-5" />
        </button>
      )}
      <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50">
        <div className="bg-white rounded-full shadow px-1 h-10 flex items-center gap-2">
          <Link
            href={getHomeLink()}
            className={`p-1.5 rounded-full transition-colors ${
              isActive("/") || isInShop
                ? "text-black"
                : "text-black hover:bg-gray-100"
            }`}
          >
            <Home className={`h-5 w-5 ${isActive("/") || isInShop ? "text-black" : "text-gray-500"}`} />
          </Link>
          <Link
            href="/search"
            className={`p-1.5 rounded-full transition-colors ${
              pathname.includes("/search")
                ? "text-black"
                : "text-black hover:bg-gray-100"
            }`}
          >
            <Search className={`h-5 w-5 ${pathname.includes("/search") ? "text-black" : "text-gray-500"}`} />
          </Link>

          <Link
            href="/orders"
            className={`p-1.5 rounded-full transition-colors ${
              pathname.includes("/orders")
                ? "text-black"
                : "text-black hover:bg-gray-100"
            }`}
          >
            <Package className={`h-5 w-5 ${pathname.includes("/orders") ? "text-black" : "text-gray-500"}`} />
          </Link>
        </div>
      </div>
      {cartCount > 0 && (
        <div className="fixed bottom-8 left-3/4 transform -translate-x-1/2 z-50">
          <div>
            <Link
              href={getCartPath()}
              className="flex items-center justify-center w-10 h-10 rounded-full shadow transition-colors relative bg-blue-600 hover:bg-blue-800"
            >
              <ShoppingCart
                className="-ml-0.5 h-6 w-6 text-white"
                fill="#fff"
              />
              <span className="absolute w-10 h-10 -top-[0.02rem] -right-[0.05rem] rounded-full text-blue-600 font-semibold text-[0.60rem] flex items-center justify-center">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
