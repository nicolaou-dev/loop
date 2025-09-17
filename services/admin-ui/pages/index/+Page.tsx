"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listShops } from "@/api/shops";
import { useEffect, useState } from "react";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { RequireAuth } from "@/components/RequireAuth";

export default function Page() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchShops() {
      try {
        const shopList = await listShops();
        setShops(shopList);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load shops");
      } finally {
        setLoading(false);
      }
    }

    fetchShops();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <h1 className="text-2xl font-bold">Shops</h1>
        <Button asChild>
          <a href="/create">Create a new shop</a>
        </Button>
        <p>Loading shops...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 p-6">
        <h1 className="text-2xl font-bold">Shops</h1>
        <Button asChild>
          <a href="/create">Create a new shop</a>
        </Button>
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-600">Error: {error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <RequireAuth>
      <div className="space-y-4 p-6">
        <h1 className="text-2xl font-bold">Shops</h1>
        <Button asChild>
          <a href="/create">Create a new shop</a>
        </Button>

        {shops.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">No shops found. Create your first shop to get started!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <Card key={shop.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{shop.name}</CardTitle>
                      <CardDescription>@{shop.slug}</CardDescription>
                    </div>
                    <Badge variant="secondary">Shop</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {shop.description && <p className="text-sm text-muted-foreground mb-2">{shop.description}</p>}
                  {shop.phone && <p className="text-sm text-muted-foreground">📞 +357 {shop.phone}</p>}
                  <div className="mt-4">
                    <Button asChild variant="outline" size="sm">
                      <a href={`/${shop.slug}`}>Manage Shop</a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </RequireAuth>
  );
}
