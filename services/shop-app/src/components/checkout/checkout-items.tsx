import { StackedImages } from "@/components/ui/stacked-images";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { formatEuroPrice } from "@/lib/price-utils";
import { GetCheckoutResponse } from "@buf/loopmart_loopmart.bufbuild_es/checkout/v1/checkout_pb";

interface CheckoutItemsProps {
  checkout: GetCheckoutResponse;
}

export function CheckoutItems({ checkout }: CheckoutItemsProps) {
  const totalQuantity = checkout.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  
  return (
    <Accordion type="single" collapsible className="mb-6">
      <AccordionItem value="order-summary" className="rounded-lg bg-slate-50">
        <AccordionTrigger className="p-5 hover:no-underline [&>svg]:hidden">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4">
              <StackedImages
                images={checkout.items.map((item) => ({
                  url: item.imageUrl,
                  alt: item.productName,
                }))}
                maxImages={3}
                size={48}
              />
              <div className="text-left">
                <p className="text-xs text-gray-600">Order total</p>
                <p className="text-sm font-medium text-gray-800">
                  {totalQuantity} item{totalQuantity > 1 ? "s" : ""}
                </p>
              </div>
            </div>
            <span className="text-lg font-semibold text-gray-800">
              {formatEuroPrice(checkout.total)}
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-6 pb-4">
          <div className="space-y-4">
            {checkout.items.map((item) => (
              <div
                key={item.variantId}
                className="flex items-center justify-between py-2"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-12 h-12 object-cover rounded"
                  />
                  <div>
                    <h3 className="text-sm font-medium text-gray-800">
                      {item.productName}
                    </h3>
                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                      <p className="text-xs text-gray-500">
                        {item.selectedOptions.map((opt) => opt.value).join(" • ")}
                      </p>
                    )}
                    <p className="text-xs text-gray-600">
                      {item.quantity} x {formatEuroPrice(item.unitPrice)}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-800">
                  {formatEuroPrice(item.totalPrice)}
                </span>
              </div>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}