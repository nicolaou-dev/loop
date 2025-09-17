"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Minus, Plus } from "lucide-react";

interface QuantitySelectorProps {
  initialQuantity?: number;
  min?: number;
  max?: number;
  onChange?: (quantity: number) => void;
  className?: string;
}

export function QuantitySelector({
  initialQuantity = 1,
  min = 1,
  max = 99,
  onChange,
  className = "",
}: QuantitySelectorProps) {
  const [quantity, setQuantity] = useState(initialQuantity);

  const updateQuantity = (newQuantity: number) => {
    const clampedQuantity = Math.max(min, Math.min(max, newQuantity));
    setQuantity(clampedQuantity);
    onChange?.(clampedQuantity);
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Button
        variant="secondary"
        size="icon"
        className="h-6 w-6"
        onClick={() => updateQuantity(quantity - 1)}
        disabled={quantity <= min}
      >
        <Minus className="h-3 w-3 text-gray-500" />
      </Button>

      <span className="min-w-[1rem] text-center text-xs">
        {quantity}
      </span>

      <Button
        variant="secondary"
        size="icon"
        className="h-6 w-6"
        onClick={() => updateQuantity(quantity + 1)}
        disabled={quantity >= max}
      >
        <Plus className="h-3 w-3 text-gray-500" />
      </Button>
    </div>
  );
}