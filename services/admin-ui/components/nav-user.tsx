"use client";

import { ChevronsUpDown, Check, Store, LogOut, Home } from "lucide-react";
import { useState, useEffect } from "react";
import { navigate } from "vike/client/router";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { usePageContext } from "vike-react/usePageContext";
import { listShops } from "@/api/shops";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { authClient } from "@/lib/auth-client";

export function NavUser() {
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.["shop-slug"];
  const [shops, setShops] = useState<Shop[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchShops() {
      try {
        const userShops = await listShops();
        setShops(userShops);
      } catch (error) {
        console.error("Failed to fetch user shops:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchShops();
  }, []);

  const currentShop = shops?.find((shop) => shop.slug === shopSlug);
  const displayName = currentShop?.name;
  const avatarImage = `https://avatars.dicebear.com/api/initials/${displayName}.svg`;

  const handleShopSwitch = async (shopSlug: string) => {
    try {
      navigate(`/${shopSlug}`);
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to switch shop:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      navigate("/signin");
    } catch (error) {
      console.error("Failed to logout:", error);
    }
  };

  const handleHome = () => {
    navigate("/");
    setIsOpen(false);
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage src={avatarImage} alt={displayName} />
                <AvatarFallback className="rounded-lg">{displayName?.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>

              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{displayName}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            side="bottom"
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={avatarImage} alt={displayName} />
                  <AvatarFallback className="rounded-lg">{displayName?.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{displayName}</span>
                  <span className="truncate text-xs">{shopSlug}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">Shops</DropdownMenuLabel>
            {loading ? (
              <DropdownMenuItem disabled className="gap-2 p-2">
                <div className="text-sm text-muted-foreground">Loading shops...</div>
              </DropdownMenuItem>
            ) : shops?.length ? (
              shops.map((shop) => (
                <DropdownMenuItem key={shop.id} onClick={() => handleShopSwitch(shop.slug)} className="gap-2 p-2">
                  <div className="flex size-6 items-center justify-center rounded-sm border">
                    <Store className="size-4 shrink-0" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{shop.name}</div>
                    <div className="text-xs text-muted-foreground">/{shop.slug}</div>
                  </div>
                  {shop.slug === shopSlug && <Check className="size-4 ml-auto" />}
                </DropdownMenuItem>
              ))
            ) : (
              <DropdownMenuItem disabled className="gap-2 p-2">
                <div className="text-sm text-muted-foreground">No shops found</div>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleHome} className="gap-2 p-2">
              <Home className="size-4 shrink-0" />
              <span>Home</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout} className="gap-2 p-2 text-red-600 hover:text-red-700">
              <LogOut className="size-4 shrink-0" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
