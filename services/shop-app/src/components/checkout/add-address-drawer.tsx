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

interface AddAddressDrawerProps {
  checkoutId: string;
  onAddressAdded?: () => void;
}

export function AddAddressDrawer({ 
  checkoutId, 
  onAddressAdded 
}: AddAddressDrawerProps) {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <p className="text-blue-700 px-2 cursor-pointer">
          + Add New Address
        </p>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Add New Address</DrawerTitle>
          <DrawerDescription>
            Add a new delivery address to your account
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4 py-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <p className="text-yellow-800 text-sm">
              TODO: Implement address form and save functionality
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