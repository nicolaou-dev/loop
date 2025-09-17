"use client";

import {
  HelpCircleIcon,
  HomeIcon,
  TagIcon,
  InboxIcon,
  SettingsIcon,
  UsersIcon,
  ImageIcon,
  PercentIcon,
  StoreIcon,
  ShoppingBagIcon,
  CreditCardIcon,
} from "lucide-react";

import { NavSalesChannels } from "@/components/nav-sales-channels";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { usePageContext } from "vike-react/usePageContext";

const getNavData = (shopSlug: string) => ({
  navMain: [
    {
      title: "Home",
      url: `/${shopSlug}`,
      icon: HomeIcon,
    },
    {
      title: "Orders",
      url: `/${shopSlug}/orders`,
      icon: InboxIcon,
    },
    {
      title: "Products",
      url: `/${shopSlug}/products`,
      icon: TagIcon,
    },
    {
      title: "Finance",
      url: `/${shopSlug}/finance`,
      icon: CreditCardIcon,
    },
    {
      title: "Customers",
      url: `/${shopSlug}/customers`,
      icon: UsersIcon,
    },
    {
      title: "Content",
      url: "#",
      icon: ImageIcon,
    },
    {
      title: "Discounts",
      url: "#",
      icon: PercentIcon,
    },
  ],
  navSecondary: [
    {
      title: "Get Help",
      url: "#",
      icon: HelpCircleIcon,
    },
    {
      title: "Settings",
      url: "#",
      icon: SettingsIcon,
    },
  ],
  salesChannels: [
    {
      name: "Online",
      url: "#",
      icon: StoreIcon,
    },
    {
      name: "Point of Sale",
      url: "#",
      icon: ShoppingBagIcon,
    },
  ],
});

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.["shop-slug"];
  const data = getNavData(shopSlug);

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <NavUser />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavSalesChannels items={data.salesChannels} />
      </SidebarContent>
      <SidebarFooter>
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarFooter>
    </Sidebar>
  );
}
