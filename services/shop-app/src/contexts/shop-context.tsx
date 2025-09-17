"use client";

import { createContext, useContext } from "react";

interface Shop {
  id: string;
  slug: string;
  name: string;
  description?: string;
}

interface ShopContextType {
  shop: Shop | null;
}

const ShopContext = createContext<ShopContextType>({ shop: null });

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error("useShop must be used within a ShopProvider");
  }
  return context;
}

export function ShopProvider({ 
  children, 
  shop 
}: { 
  children: React.ReactNode; 
  shop: Shop | null;
}) {
  return (
    <ShopContext.Provider value={{ shop }}>
      {children}
    </ShopContext.Provider>
  );
}