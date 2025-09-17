import Link from "next/link";
import { GetCheckoutResponse } from "@buf/loopmart_loopmart.bufbuild_es/checkout/v1/checkout_pb";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";

interface CheckoutHeadingProps {
  phone?: Shop["phone"];
  checkout: GetCheckoutResponse;
}

export function CheckoutHeading({ phone, checkout }: CheckoutHeadingProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <Link
        href={`/s/${checkout?.shop?.name}`}
        className="flex items-center gap-2"
      >
        <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-gray-700 font-bold text-xs">
            {checkout?.shop?.name.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="text-xs font-medium text-gray-800 capitalize">
          <p className="font-medium mb-0.5">{checkout?.shop?.name}</p>
          {phone && <p>{phone}</p>}
        </div>
      </Link>
      <Link
        href="/cart"
        className="text-muted-foreground text-sm hover:underline"
      >
        Back to cart
      </Link>
    </div>
  );
}

