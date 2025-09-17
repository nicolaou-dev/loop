"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, X, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { z } from "zod";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface SelectedOption {
  name: string;
  value: string;
}

export interface ProductVariant {
  id?: string;
  price: string;
  selectedOptions: SelectedOption[];
}

export interface ProductOption {
  name: string;
  values: string[];
}

export interface VariantManagerProps {
  variants: ProductVariant[];
  onChange: (variants: ProductVariant[]) => void;
  hasVariants: boolean;
  onHasVariantsChange: (hasVariants: boolean) => void;
  basePrice: string;
  disabled?: boolean;
}

const optionSchema = z.object({
  name: z.string().min(1, "Option name is required"),
  values: z.array(z.string().min(1, "Option value is required")).min(1, "At least one value is required"),
});

const optionsFormSchema = z.object({
  options: z.array(optionSchema).min(1, "At least one option is required"),
});

type OptionsFormData = z.infer<typeof optionsFormSchema>;

export default function VariantManager({
  variants,
  onChange,
  hasVariants,
  onHasVariantsChange,
  basePrice,
  disabled = false,
}: VariantManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [options, setOptions] = useState<ProductOption[]>([]);

  // Initialize options from existing variants
  useEffect(() => {
    if (variants.length > 0 && options.length === 0 && hasVariants) {
      // Extract options from existing variants
      const optionMap = new Map<string, Set<string>>();

      variants.forEach((variant) => {
        variant.selectedOptions.forEach((opt) => {
          if (!optionMap.has(opt.name)) {
            optionMap.set(opt.name, new Set());
          }
          optionMap.get(opt.name)!.add(opt.value);
        });
      });

      const extractedOptions: ProductOption[] = Array.from(optionMap.entries()).map(([name, values]) => ({
        name,
        values: Array.from(values),
      }));

      setOptions(extractedOptions);
    }
  }, [variants, options.length, hasVariants]);

  const form = useForm<OptionsFormData>({
    resolver: zodResolver(optionsFormSchema),
    defaultValues: {
      options: [{ name: "", values: [""] }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "options",
  });

  const handleAddOption = () => {
    append({ name: "", values: [""] });
  };

  const handleRemoveOption = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  const handleAddValue = (optionIndex: number, currentValues: string[]) => {
    const newValues = [...currentValues, ""];
    form.setValue(`options.${optionIndex}.values`, newValues);
  };

  const handleRemoveValue = (optionIndex: number, valueIndex: number, currentValues: string[]) => {
    if (currentValues.length > 1) {
      const newValues = currentValues.filter((_, i) => i !== valueIndex);
      form.setValue(`options.${optionIndex}.values`, newValues);
    }
  };


  const generateVariantMatrix = (
    options: ProductOption[],
    existingVariants: ProductVariant[] = [],
  ): ProductVariant[] => {
    if (options.length === 0) return [];

    const combinations: SelectedOption[][] = [];

    const generateCombinations = (currentCombination: SelectedOption[], optionIndex: number) => {
      if (optionIndex === options.length) {
        combinations.push([...currentCombination]);
        return;
      }

      const option = options[optionIndex];
      for (const value of option.values) {
        if (value.trim()) {
          // Only include non-empty values
          currentCombination.push({ name: option.name, value });
          generateCombinations(currentCombination, optionIndex + 1);
          currentCombination.pop();
        }
      }
    };

    generateCombinations([], 0);

    // Create a map of existing variants for quick lookup
    const existingVariantMap = new Map<string, { id?: string; price: string }>();
    existingVariants.forEach((variant) => {
      const key = variant.selectedOptions
        .map((opt) => `${opt.name}:${opt.value}`)
        .sort()
        .join("|");
      existingVariantMap.set(key, { id: variant.id, price: variant.price });
    });

    // Track which existing variants have been used for price inheritance
    const usedExistingVariants = new Set<string>();

    return combinations.map((selectedOptions) => {
      const key = selectedOptions
        .map((opt) => `${opt.name}:${opt.value}`)
        .sort()
        .join("|");
      const existingVariant = existingVariantMap.get(key);

      // If exact match exists, use its price
      if (existingVariant?.id) {
        return {
          id: existingVariant.id,
          price: existingVariant.price,
          selectedOptions,
        };
      }

      // For new variants, check two scenarios:
      // 1. Adding options: inherit price from first matching existing variant (keep first duplicate)
      // 2. Removing options: find any existing variant that contains this combination
      let inheritedPrice = "";
      
      // First check if this is a subset (option was removed)
      for (const variant of existingVariants) {
        if (!variant.price) continue;
        
        // Check if current combination is a subset of an existing variant
        const isSubset = selectedOptions.every(newOpt =>
          variant.selectedOptions.some(existingOpt => 
            existingOpt.name === newOpt.name && existingOpt.value === newOpt.value
          )
        );
        
        if (isSubset) {
          inheritedPrice = variant.price;
          break; // Use the first match found
        }
      }
      
      // If no price found and we're adding options (not removing)
      if (!inheritedPrice) {
        for (const [existingKey, existingData] of existingVariantMap.entries()) {
          if (usedExistingVariants.has(existingKey)) continue; // Skip if already used
          
          // Check if the new variant contains all options from the existing variant
          const existingOptions = existingKey.split("|").map(part => {
            const [name, value] = part.split(":");
            return { name, value };
          });
          
          const containsAllExistingOptions = existingOptions.every(existingOpt =>
            selectedOptions.some(newOpt => 
              newOpt.name === existingOpt.name && newOpt.value === existingOpt.value
            )
          );
          
          if (containsAllExistingOptions) {
            inheritedPrice = existingData.price;
            usedExistingVariants.add(existingKey);
            break;
          }
        }
      }
      
      return {
        id: undefined,
        price: inheritedPrice,
        selectedOptions,
      };
    });
  };

  const handleSubmitOptions = (data: OptionsFormData) => {
    // Filter out empty options and values
    const validOptions = data.options
      .filter((option) => option.name.trim() && option.values.some((value) => value.trim()))
      .map((option) => ({
        ...option,
        values: option.values.filter((value) => value.trim()),
      }));

    setOptions(validOptions);
    const newVariants = generateVariantMatrix(validOptions, variants);
    onChange(newVariants);
    onHasVariantsChange(validOptions.length > 0);

    // Reset form and close dialog
    form.reset({
      options: [{ name: "", values: [""] }],
    });
    setIsDialogOpen(false);
  };

  const handleDeleteVariant = (index: number) => {
    const updatedVariants = variants.filter((_, i) => i !== index);
    onChange(updatedVariants);

    // If no variants left, turn off variants
    if (updatedVariants.length === 0) {
      onHasVariantsChange(false);
      setOptions([]);
    }
  };

  const handleVariantPriceChange = (index: number, newPrice: string) => {
    const updatedVariants = [...variants];
    updatedVariants[index] = {
      ...updatedVariants[index],
      price: newPrice,
    };
    onChange(updatedVariants);
  };

  const renderVariantOptions = (options: SelectedOption[]) => {
    return options.map((option) => option.value).join(' / ');
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Variants</h3>

        {!hasVariants ? (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={disabled}>
                <Plus className="h-4 w-4 mr-2" />
                Add options like size or color
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl" onClick={(e) => e.stopPropagation()}>
              <DialogHeader>
                <DialogTitle>Add Product Options</DialogTitle>
              </DialogHeader>

              <Form {...form}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit(handleSubmitOptions)(e);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
                      e.preventDefault();
                    }
                  }}
                  className="space-y-6"
                >
                  <div className="space-y-4">
                    {fields.map((field, optionIndex) => {
                      const currentValues = form.watch(`options.${optionIndex}.values`) || [""];

                      return (
                        <Card key={field.id} className="p-4">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <FormField
                                control={form.control}
                                name={`options.${optionIndex}.name`}
                                render={({ field }) => (
                                  <FormItem className="flex-1 mr-4">
                                    <FormLabel>Option name</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., Size, Color" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              {fields.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveOption(optionIndex)}
                                  className="mt-6"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>

                            <div className="space-y-2">
                              <FormLabel>Option values</FormLabel>
                              {currentValues.map((_, valueIndex) => (
                                <div key={valueIndex} className="flex items-center space-x-2">
                                  <FormField
                                    control={form.control}
                                    name={`options.${optionIndex}.values.${valueIndex}`}
                                    render={({ field }) => (
                                      <FormItem className="flex-1">
                                        <FormControl>
                                          <Input placeholder="e.g., Small, Medium, Large" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveValue(optionIndex, valueIndex, currentValues)}
                                    disabled={currentValues.length === 1}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAddValue(optionIndex, currentValues)}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add value
                              </Button>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>

                  <Button type="button" variant="outline" onClick={handleAddOption}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add another option
                  </Button>

                  <div className="flex items-center space-x-2 pt-4">
                    <Button type="button" onClick={() => form.handleSubmit(handleSubmitOptions)()}>
                      Done
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        ) : (
          <>
            {/* Display existing options */}
            {options.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <Dialog
                    open={isDialogOpen}
                    onOpenChange={(open) => {
                      if (open) {
                        // Populate form with existing options when opening
                        form.reset({
                          options: options.map((opt) => ({
                            name: opt.name,
                            values: opt.values.length > 0 ? opt.values : [""],
                          })),
                        });
                      }
                      setIsDialogOpen(open);
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" disabled={disabled}>
                        Edit options
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl" onClick={(e) => e.stopPropagation()}>
                      <DialogHeader>
                        <DialogTitle>Edit Product Options</DialogTitle>
                      </DialogHeader>

                      <Form {...form}>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            form.handleSubmit(handleSubmitOptions)(e);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
                              e.preventDefault();
                            }
                          }}
                          className="space-y-6"
                        >
                          <div className="space-y-4">
                            {fields.map((field, optionIndex) => {
                              const currentValues = form.watch(`options.${optionIndex}.values`) || [""];

                              return (
                                <Card key={field.id} className="p-4">
                                  <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                      <FormField
                                        control={form.control}
                                        name={`options.${optionIndex}.name`}
                                        render={({ field }) => (
                                          <FormItem className="flex-1 mr-4">
                                            <FormLabel>Option name</FormLabel>
                                            <FormControl>
                                              <Input placeholder="e.g., Size, Color" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                          </FormItem>
                                        )}
                                      />
                                      {fields.length > 1 && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleRemoveOption(optionIndex)}
                                          className="mt-6"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      )}
                                    </div>

                                    <div className="space-y-2">
                                      <FormLabel>Option values</FormLabel>
                                      {currentValues.map((_, valueIndex) => (
                                        <div key={valueIndex} className="flex items-center space-x-2">
                                          <FormField
                                            control={form.control}
                                            name={`options.${optionIndex}.values.${valueIndex}`}
                                            render={({ field }) => (
                                              <FormItem className="flex-1">
                                                <FormControl>
                                                  <Input placeholder="e.g., Small, Medium, Large" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                              </FormItem>
                                            )}
                                          />
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleRemoveValue(optionIndex, valueIndex, currentValues)}
                                            disabled={currentValues.length === 1}
                                          >
                                            <X className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      ))}
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleAddValue(optionIndex, currentValues)}
                                      >
                                        <Plus className="h-4 w-4 mr-1" />
                                        Add value
                                      </Button>
                                    </div>
                                  </div>
                                </Card>
                              );
                            })}
                          </div>

                          <Button type="button" variant="outline" onClick={handleAddOption}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add another option
                          </Button>

                          <div className="flex items-center space-x-2 pt-4">
                            <Button type="submit">Done</Button>
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                              Cancel
                            </Button>
                          </div>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="space-y-3">
                  {options.map((option, index) => (
                    <div key={index} className="border rounded-md p-3 space-y-1">
                      <div className="font-medium text-sm">{option.name}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {option.values.map((value, valueIndex) => (
                          <Badge key={valueIndex} variant="secondary" className="font-normal">
                            {value}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Variants Table */}
            {variants.length > 0 && (
              <div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {options.map((option, index) => (
                        <TableHead 
                          key={option.name} 
                          className={index === options.length - 1 ? "" : "w-32"}
                        >
                          {option.name}
                        </TableHead>
                      ))}
                      <TableHead className="w-32">Price</TableHead>
                      <TableHead className="w-20">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variants.map((variant, index) => (
                      <TableRow key={index}>
                        {options.map((option) => {
                          const selectedOption = variant.selectedOptions.find(
                            (opt) => opt.name === option.name
                          );
                          return (
                            <TableCell key={option.name}>
                              {selectedOption?.value || '-'}
                            </TableCell>
                          );
                        })}
                        <TableCell>
                          <Input
                            value={variant.price}
                            onChange={(e) => handleVariantPriceChange(index, e.target.value)}
                            placeholder="€ 15.00"
                            className={cn(
                              "w-32",
                              !variant.price && "border-red-500 focus:border-red-500"
                            )}
                            disabled={disabled}
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteVariant(index)}
                            disabled={disabled}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

