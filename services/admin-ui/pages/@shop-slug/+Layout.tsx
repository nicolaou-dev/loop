import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { RequireAuth } from "@/components/RequireAuth";
import React from "react";

export { Layout };

function Layout({ children }: { children: React.ReactNode }) {

  return (
    <RequireAuth>
      <SidebarProvider>
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-col gap-2 p-4">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RequireAuth>
  );
}
