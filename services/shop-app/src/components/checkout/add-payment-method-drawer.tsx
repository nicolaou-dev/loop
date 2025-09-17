"use client";

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";

interface AddPaymentMethodDrawerProps {
  checkoutId: string;
  onPaymentMethodAdded?: () => void;
}

export function AddPaymentMethodDrawer({ 
  checkoutId, 
  onPaymentMethodAdded 
}: AddPaymentMethodDrawerProps) {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <p className="text-blue-700 px-2 cursor-pointer">
          + Add a debit or credit card
        </p>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Add New Payment Method</DrawerTitle>
          <DrawerDescription>
            Add a new debit or credit card to your account
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4 py-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <p className="text-yellow-800 text-sm">
              TODO: Implement setup intent creation RPC and payment form
            </p>
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Cancel</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}