import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { Product } from "@buf/loopmart_loopmart.bufbuild_es/product/v1/product_pb";

interface ShopCardProps {
  shop: Shop;
  products: Product[];
}

export function ShopCard({ shop, products }: ShopCardProps) {
  return (
    <div>
      <Link href={`/s/${shop.slug}`} className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-gray-700 font-bold text-xs">
            {shop.name.charAt(0).toUpperCase()}
          </span>
        </div>
        <div>
          <h3 className="text-sm font-medium text-gray-800">{shop.name}</h3>
        </div>
      </Link>

      <div className="flex-1"></div>

      {products.length > 0 ? (
        <div className="overflow-x-auto scrollbar-hide">
          <div className="flex gap-2">
            {products.map((product) => (
              <Link
                href={`/s/${shop.slug}/products/${product.id}`}
                key={product.id}
                className="flex-shrink-0"
                style={{
                  width: "calc(47% - 2px)",
                  minWidth: "calc(47% - 2px)",
                }}
              >
                <div className="hover:opacity-80 transition-opacity cursor-pointer">
                  <div className="aspect-square bg-muted bg-opacity-90 flex items-center justify-center rounded-2xl overflow-hidden">
                    <img
                      src={getCloudinaryUrl(
                        product.imageUrl,
                        "c_fit,w_500,h_500,q_auto,f_auto",
                      )}
                      alt={product.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-1">
                    <h4 className="text-xs font-medium line-clamp-1 mb-1 text-gray-800">
                      {product.name}
                    </h4>
                    {product.variants && product.variants[0] && (
                      <p className="text-xs font-semibold text-gray-800">
                        €{(Number(product.variants[0].price) / 100).toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-end">
          <p className="text-xs text-gray-600 opacity-70">
            No products available
          </p>
        </div>
      )}
    </div>
  );
}
