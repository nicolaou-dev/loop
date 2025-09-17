"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ProductVariant } from "@/lib/api-clients";

interface VariantSelectorProps {
  variants: ProductVariant[];
  selectedVariantId?: string;
  onVariantChange: (variant: ProductVariant) => void;
  className?: string;
}

interface OptionValue {
  name: string;
  values: string[];
}

export function VariantSelector({
  variants,
  selectedVariantId,
  onVariantChange,
  className,
}: VariantSelectorProps) {
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null,
  );

  // Extract all available options from variants
  const availableOptions = (): OptionValue[] => {
    const optionsMap = new Map<string, Set<string>>();

    variants.forEach((variant) => {
      variant.selectedOptions?.forEach((option) => {
        if (!optionsMap.has(option.name)) {
          optionsMap.set(option.name, new Set());
        }
        optionsMap.get(option.name)?.add(option.value);
      });
    });

    return Array.from(optionsMap.entries()).map(([name, values]) => ({
      name,
      values: Array.from(values),
    }));
  };

  // Find matching variant based on selected options
  const findMatchingVariant = (selections: Record<string, string>) => {
    return variants.find((variant) => {
      const variantOptions = variant.selectedOptions || [];

      // Check if all selected options match this variant
      return Object.entries(selections).every(([name, value]) => {
        return variantOptions.some(
          (opt) => opt.name === name && opt.value === value,
        );
      });
    });
  };

  // Initialize with selected variant or first variant
  useEffect(() => {
    if (variants.length > 0) {
      // Use the selected variant if provided, otherwise use first variant
      const targetVariant = selectedVariantId 
        ? variants.find(v => v.id === selectedVariantId) || variants[0]
        : variants[0];
      
      // Only update if the variant actually changed
      if (!selectedVariant || selectedVariant.id !== targetVariant.id) {
        setSelectedVariant(targetVariant);

        // Set initial options from the target variant
        const newOptions: Record<string, string> = {};
        targetVariant.selectedOptions?.forEach((opt) => {
          newOptions[opt.name] = opt.value;
        });
        setSelectedOptions(newOptions);
      }
    }
  }, [variants, selectedVariantId, selectedVariant]); // Include selectedVariant in dependencies

  const handleOptionChange = (optionName: string, value: string) => {
    const newSelections = { ...selectedOptions, [optionName]: value };
    setSelectedOptions(newSelections);

    const matchingVariant = findMatchingVariant(newSelections);
    if (matchingVariant) {
      setSelectedVariant(matchingVariant);
      onVariantChange(matchingVariant);
    }
  };

  const options = availableOptions();

  if (options.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-4", className)}>
      {options.map((option) => (
        <div key={option.name}>
          <p className="text-xs mb-2 font-medium">{option.name}</p>
          <div className="flex flex-wrap gap-2">
            {option.values.map((value) => {
              const isSelected = selectedOptions[option.name] === value;
              const isAvailable = variants.some((variant) =>
                variant.selectedOptions?.some(
                  (opt) => opt.name === option.name && opt.value === value,
                ),
              );

              return (
                <button
                  key={value}
                  onClick={() => handleOptionChange(option.name, value)}
                  disabled={!isAvailable}
                  className={cn(
                    "px-3 py-2 text-xs font-medium border rounded-full transition-colors bg-gray-100",
                    isSelected
                      ? "border-black"
                      : "border-transparent hover:border-gray-400",
                    !isAvailable && "opacity-50 cursor-not-allowed",
                  )}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

