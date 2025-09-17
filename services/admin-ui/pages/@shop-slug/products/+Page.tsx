"use client";

import { Button } from "@/components/ui/button";
import { Data } from "./+data";
import { useData } from "vike-react/useData";
import { DataTable } from "@/components/products-table";
import { usePageContext } from "vike-react/usePageContext";

export default function ProductForm() {
  const data = useData<Data>();
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.["shop-slug"] || "admin";

  const { products = [], error } = data;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-gray-600">Manage your shop products</p>
        </div>
        <Button asChild>
          <a href={`/${shopSlug}/products/new`}>Add Product</a>
        </Button>
      </div>

      {/* Products Table */}
      {error ? (
        <div className="text-center py-12">
          <p className="text-red-600">{error}</p>
        </div>
      ) : (
        <DataTable data={products} />
      )}
    </div>
  );
}
