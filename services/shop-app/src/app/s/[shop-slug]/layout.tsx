import { getShopBySlug } from "@/lib/shop-actions";
import { ShopProvider } from "@/contexts/shop-context";
import { notFound } from "next/navigation";

interface ShopLayoutProps {
  children: React.ReactNode;
  params: Promise<{ "shop-slug": string }>;
}

export default async function ShopLayout({ 
  children, 
  params 
}: ShopLayoutProps) {
  const { "shop-slug": shopSlug } = await params;
  const shop = await getShopBySlug(shopSlug);
  
  if (!shop) {
    notFound();
  }

  return (
    <ShopProvider shop={shop}>
      {children}
    </ShopProvider>
  );
}