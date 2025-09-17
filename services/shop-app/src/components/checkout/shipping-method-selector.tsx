"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { ShippingMethod } from "@/lib/checkout-actions";
import { cx } from "class-variance-authority";
import { formatPrice } from "@/lib/price-utils";

interface ShippingMethodSelectorProps {
  shippingMethods: ShippingMethod[];
}

export function ShippingMethodSelector({
  shippingMethods,
}: ShippingMethodSelectorProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { setValue, watch } = useFormContext();
  const selectedShippingMethodId = watch("shippingMethodId");

  const handleShippingMethodSelect = (shippingMethodId: string) => {
    setValue("shippingMethodId", shippingMethodId);
  };

  const selectedShippingMethod = shippingMethods.find(
    (sm) => sm.id === selectedShippingMethodId,
  );


  return (
    <div>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex w-full justify-between hover:no-underline font-normal p-0 text-left [&[data-state=open]>svg]:rotate-180">
          <div className="flex flex-col items-start space-y-1 w-full">
            <div className="text-gray-500 font-medium">Delivery Method</div>
            {!isOpen && selectedShippingMethod && (
              <div className="flex items-center space-x-2">
                <span>{selectedShippingMethod.name}</span>
                <span className="text-gray-500 text-sm">
                  {formatPrice(selectedShippingMethod.price)} •{" "}
                  {selectedShippingMethod.estimatedDays}
                </span>
              </div>
            )}
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
        </CollapsibleTrigger>
        <CollapsibleContent className="py-2">
          <div className="space-y-3">
            {shippingMethods.map((sm) => (
              <div
                key={sm.id}
                className={cx(
                  "bg-slate-50 flex items-center cursor-pointer hover:bg-slate-50 p-4 rounded",
                  selectedShippingMethodId === sm.id
                    ? "border border-blue-500"
                    : "border border-transparent",
                )}
                onClick={() => handleShippingMethodSelect(sm.id)}
              >
                <input
                  type="radio"
                  id={`sm-${sm.id}`}
                  name="shippingMethod"
                  value={sm.id}
                  checked={selectedShippingMethodId === sm.id}
                  onChange={() => {}} // Handled by parent div onClick
                  className="mr-3"
                />
                <label
                  htmlFor={`sm-${sm.id}`}
                  className="flex items-center cursor-pointer flex-1"
                >
                  <div className="flex items-center justify-between w-full">
                    <div>
                      <div className="font-medium">{sm.name}</div>
                      <div className="text-sm text-gray-500">
                        {sm.description}
                      </div>
                      <div className="text-sm text-gray-500">
                        {sm.estimatedDays}
                      </div>
                    </div>
                    <div className="font-medium">{formatPrice(sm.price)}</div>
                  </div>
                </label>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
