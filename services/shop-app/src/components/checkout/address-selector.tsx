"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { AddAddressDrawer } from "./add-address-drawer";
import { cx } from "class-variance-authority";
import { Address } from "@buf/loopmart_loopmart.bufbuild_es/address/v1/address_pb";

interface AddressSelectorProps {
  checkoutId: string;
  addresses: Address[];
}

export function AddressSelector({
  checkoutId,
  addresses,
}: AddressSelectorProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { setValue, getValues } = useFormContext();
  const selectedAddressId = getValues("addressId");

  const handleAddressSelect = (addressId: string) => {
    setValue("addressId", addressId);
    setIsOpen(false); // Collapse when address is selected
  };

  const selectedAddress = addresses.find(
    (addr) => addr.id === selectedAddressId,
  );

  return (
    <div>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex w-full justify-between hover:no-underline font-normal p-0 text-left [&[data-state=open]>svg]:rotate-180">
          <div className="flex flex-col items-start space-y-1 w-full">
            <div className="text-gray-500 font-medium">Deliver To</div>
            {!isOpen && selectedAddress && (
              <p className="font-normal">
                {selectedAddress.name}, {selectedAddress.line1}
                {selectedAddress.line2 && `, ${selectedAddress.line2}`},{" "}
                {selectedAddress.city} {selectedAddress.postalCode},{" "}
                {selectedAddress.country} - {selectedAddress.phone}
              </p>
            )}
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
        </CollapsibleTrigger>
        <CollapsibleContent className="py-2">
          <div className="space-y-3">
            {addresses.map((address) => (
              <div
                key={address.id}
                className={cx(
                  "bg-slate-50 flex items-center cursor-pointer hover:bg-slate-50 p-4 rounded",
                  selectedAddressId === address.id
                    ? "border border-blue-500"
                    : "border border-transparent",
                )}
                onClick={() => handleAddressSelect(address.id)}
              >
                <input
                  type="radio"
                  id={`addr-${address.id}`}
                  name="address"
                  value={address.id}
                  checked={selectedAddressId === address.id}
                  onChange={() => {}} // Handled by parent div onClick
                  className="mr-3"
                />
                <label
                  htmlFor={`addr-${address.id}`}
                  className="flex items-center cursor-pointer flex-1"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">{address.name}</p>
                    <p>
                      {address.line1}
                      {address.line2 && `, ${address.line2}`}, {address.city}{" "}
                      {address.postalCode}, {address.country}
                    </p>
                    <p className="text-sm">{address.phone}</p>
                  </div>
                </label>
              </div>
            ))}

            <AddAddressDrawer checkoutId={checkoutId} />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
