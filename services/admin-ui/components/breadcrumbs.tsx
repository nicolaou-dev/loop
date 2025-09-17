import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { usePageContext } from "vike-react/usePageContext";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs() {
  const pageContext = usePageContext();
  const pathname = pageContext.urlPathname;

  const getBreadcrumbs = (): BreadcrumbItem[] => {
    // Extract shop slug from pathname
    const pathParts = pathname.split('/').filter(Boolean);
    const shopSlug = pathParts[0] || 'admin';
    const basePath = `/${shopSlug}`;
    
    // Always start with Dashboard
    const breadcrumbs: BreadcrumbItem[] = [
      { label: "Dashboard", href: basePath }
    ];

    if (pathname.includes("/orders")) {
      breadcrumbs.push({ label: "Orders", href: `${basePath}/orders` });
      
      if (pathname.includes("/orders/") && !pathname.endsWith("/orders")) {
        // Extract order ID from URL
        const orderId = pathname.split("/orders/")[1];
        if (orderId) {
          breadcrumbs.push({ label: `#${orderId.slice(-8).toUpperCase()}` });
        }
      }
    } else if (pathname.includes("/products")) {
      breadcrumbs.push({ label: "Products", href: `${basePath}/products` });
      
      if (pathname.endsWith("/products/new")) {
        breadcrumbs.push({ label: "New Product" });
      } else if (pathname.includes("/products/") && !pathname.endsWith("/products")) {
        breadcrumbs.push({ label: "Edit Product" });
      }
    } else if (pathname.includes("/customers")) {
      breadcrumbs.push({ label: "Customers", href: `${basePath}/customers` });
    } else if (pathname.includes("/analytics")) {
      breadcrumbs.push({ label: "Analytics", href: `${basePath}/analytics` });
    } else if (pathname.includes("/settings")) {
      breadcrumbs.push({ label: "Settings", href: `${basePath}/settings` });
    }

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {breadcrumbs.map((item, index) => (
          <div key={index} className="flex items-center">
            <BreadcrumbItem>
              {item.href ? (
                <BreadcrumbLink href={item.href}>{item.label}</BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {index < breadcrumbs.length - 1 && <BreadcrumbSeparator />}
          </div>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
