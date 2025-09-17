"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { AddPaymentMethodDrawer } from "./add-payment-method-drawer";
import { PaymentMethod } from "@buf/loopmart_loopmart.bufbuild_es/payment/v1/payment_pb";

interface PaymentMethodSelectorProps {
  checkoutId: string;
  paymentMethods: PaymentMethod[];
}

export function PaymentMethodSelector({
  checkoutId,
  paymentMethods,
}: PaymentMethodSelectorProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { setValue, getValues } = useFormContext();
  const selectedPaymentMethodId = getValues("paymentMethodId");

  const handlePaymentMethodSelect = (paymentMethodId: string) => {
    setValue("paymentMethodId", paymentMethodId);
    setIsOpen(false); // Collapse when payment method is selected
  };

  const selectedPaymentMethod = paymentMethods.find(
    (pm) => pm.id === selectedPaymentMethodId,
  );

  return (
    <div>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex w-full justify-between hover:no-underline font-normal p-0 text-left [&[data-state=open]>svg]:rotate-180">
          <div className="flex flex-col items-start space-y-1 w-full">
            <div className="text-gray-500 font-medium">Payment</div>
            {!isOpen && selectedPaymentMethod && (
              <div className="flex items-center space-x-2">
                <span className="capitalize font-medium">
                  {selectedPaymentMethod.brand}
                </span>
                <span>****{selectedPaymentMethod.last4}</span>
                <span className="text-gray-500 text-sm">
                  {selectedPaymentMethod.expMonth.toString().padStart(2, "0")}/
                  {selectedPaymentMethod.expYear}
                </span>
              </div>
            )}
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
        </CollapsibleTrigger>
        <CollapsibleContent className="py-2">
          <div className="space-y-3">
            {paymentMethods.map((paymentMethod) => (
              <div
                key={paymentMethod.id}
                className="bg-slate-50 flex items-center cursor-pointer hover:bg-slate-50 p-4 rounded"
                onClick={() => handlePaymentMethodSelect(paymentMethod.id)}
              >
                <input
                  type="radio"
                  id={`pm-${paymentMethod.id}`}
                  name="paymentMethod"
                  value={paymentMethod.id}
                  checked={selectedPaymentMethodId === paymentMethod.id}
                  onChange={() => {}} // Handled by parent div onClick
                  className="mr-3"
                />
                <label
                  htmlFor={`pm-${paymentMethod.id}`}
                  className="flex items-center cursor-pointer flex-1"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">
                      {paymentMethod.brand?.toUpperCase()} ••••{" "}
                      {paymentMethod.last4}
                    </p>
                    <p className="text-sm text-gray-500">
                      Expires {paymentMethod.expMonth}/{paymentMethod.expYear}
                    </p>
                  </div>
                </label>
              </div>
            ))}

            <AddPaymentMethodDrawer checkoutId={checkoutId} />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
