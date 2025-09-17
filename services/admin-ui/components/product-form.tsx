"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState, useRef, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { uploadProductImage } from "@/api/products";
import VariantManager, { ProductVariant } from "@/components/variant-manager";

export const formSchema = z.object({
  name: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.enum(["active", "draft"]),
  channels: z.array(z.enum(["online"])),
  type: z.string().optional(),
  brand: z.string().optional(),
  price: z.string(),
  comparePrice: z.string().optional(),
  hasVariants: z.boolean().default(false),
  variants: z.array(z.object({
    id: z.string().optional(),
    price: z.string().min(1, "Price is required for all variants"),
    selectedOptions: z.array(z.object({
      name: z.string(),
      value: z.string(),
    })),
  })).default([]),
}).refine((data) => {
  // If has variants, all variant prices must be filled
  if (data.hasVariants && data.variants.length > 0) {
    return data.variants.every(variant => variant.price && variant.price.trim() !== "");
  }
  return true;
}, {
  message: "All variant prices must be filled",
  path: ["variants"],
});

export type FormValues = z.infer<typeof formSchema>;

export interface ProductFormProps {
  defaultValues?: Partial<FormValues>;
  isEditMode?: boolean;
  pageTitle?: string;
  onSubmit: (values: FormValues) => void;
  isSubmitting?: boolean;
  productId?: string;
  shopSlug?: string;
  currentImageUrl?: string;
}

export default function ProductForm({
  defaultValues,
  isEditMode = false,
  pageTitle = "Create Product",
  onSubmit,
  isSubmitting = false,
  productId,
  shopSlug,
  currentImageUrl,
}: ProductFormProps) {
  const isMobile = useIsMobile();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "draft",
      channels: [],
      type: "",
      brand: "",
      price: "",
      comparePrice: "",
      hasVariants: false,
      variants: [],
      ...defaultValues,
    },
  });

  // Image upload state
  const [imageUrl, setImageUrl] = useState<string | null>(currentImageUrl || null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Update form when defaultValues change (e.g., when product data is loaded)
  useEffect(() => {
    if (defaultValues) {
      form.reset({
        ...form.getValues(),
        ...defaultValues,
      });
    }
  }, [defaultValues, form]);

  // Update image when currentImageUrl changes
  useEffect(() => {
    setImageUrl(currentImageUrl || null);
  }, [currentImageUrl]);

  const handleImageUpload = async (file: File) => {
    if (!productId || !shopSlug) {
      setUploadError("Product must be saved before uploading images");
      return;
    }

    if (!file.type.startsWith('image/')) {
      setUploadError("Please select a valid image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      setUploadError("Image size must be less than 10MB");
      return;
    }

    setIsUploadingImage(true);
    setUploadError(null);

    try {
      const newImageUrl = await uploadProductImage(productId, file, undefined, shopSlug);
      setImageUrl(newImageUrl);
    } catch (error) {
      console.error("Upload error:", error);
      setUploadError("Failed to upload image. Please try again.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      handleImageUpload(file);
    }
  }, [productId, shopSlug]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp']
    },
    multiple: false,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: !productId || isUploadingImage,
  });

  return (
    <>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className={cn(isMobile ? "flex-col" : "flex-row", "flex gap-8 h-full")}
        >
          <div className="flex-1 space-y-6 p-2 h-full">
            <div className={cn(isMobile ? "flex flex-col space-y-4" : "flex items-center justify-between")}>
              <div className={cn("flex items-center", isMobile ? "space-x-2 flex-wrap" : "space-x-3")}>
                <Button variant="ghost" size="icon" asChild>
                  <a href="/admin/products">
                    <ArrowLeft size={16} />
                  </a>
                </Button>
                <h1 className="text-2xl font-semibold">{pageTitle}</h1>

                <Badge
                  variant="outline"
                  className={cn(
                    "px-2 capitalize",
                    form.getValues("status") === "active"
                      ? "border-green-100 bg-green-100 text-green-800"
                      : "border-blue-100 bg-blue-100 text-blue-800",
                  )}
                >
                  {form.getValues("status") || "draft"}
                </Badge>
              </div>
              {isEditMode && (
                <div className={cn(isMobile ? "flex flex-wrap gap-2" : "flex items-center space-x-2")}>
                  <Button size="sm" variant="secondary">
                    Duplicate
                  </Button>
                  <Button size="sm" variant="secondary">
                    View
                  </Button>
                  <Button variant="secondary" size="sm">
                    Share
                  </Button>
                </div>
              )}
            </div>

            <div>
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Product Name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Product Description" className="min-h-[150px]" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div>
              <p className="scroll-m-20 font-semibold mb-6">Media</p>
              <p className="text-gray-500 text-sm mb-6">Add images to show product details and features</p>
              
              {uploadError && (
                <div className="p-3 mb-4 border rounded bg-red-50 text-red-600 text-sm">
                  {uploadError}
                </div>
              )}
              
              {!productId && (
                <div className="p-3 mb-4 border rounded bg-blue-50 text-blue-600 text-sm">
                  Save the product first to upload images
                </div>
              )}
              
              <div className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-4"} gap-4`}>
                {imageUrl && (
                  <div className="relative h-32 w-full rounded-md bg-gray-100 overflow-hidden">
                    <img 
                      src={imageUrl} 
                      alt="Product" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                <div
                  {...getRootProps()}
                  className={cn(
                    "h-32 w-full cursor-pointer border-2 border-dashed rounded-md flex flex-col items-center justify-center gap-2 transition-colors",
                    isDragActive && !isDragReject && "border-blue-400 bg-blue-50",
                    isDragReject && "border-red-400 bg-red-50",
                    !productId && "opacity-50 cursor-not-allowed",
                    isUploadingImage && "opacity-50 cursor-not-allowed",
                    !isDragActive && !isDragReject && "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                  )}
                >
                  <input {...getInputProps()} />
                  {isUploadingImage ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs text-gray-600">Uploading...</span>
                    </div>
                  ) : isDragActive ? (
                    isDragReject ? (
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-2xl">❌</span>
                        <span className="text-xs text-red-600">Invalid file type</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-2xl">📁</span>
                        <span className="text-xs text-blue-600">Drop image here</span>
                      </div>
                    )
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-2xl">📷</span>
                      <span className="text-xs text-gray-600 text-center px-2">
                        {imageUrl ? "Drag to replace or click" : "Drag image here or click to select"}
                      </span>
                      <span className="text-xs text-gray-400">JPG, PNG, GIF up to 10MB</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div>
              <p className="scroll-m-20 font-semibold mb-6">Pricing</p>
              <div className="flex gap-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input placeholder="€ 15.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="comparePrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Compare at price</FormLabel>
                      <FormControl>
                        <Input placeholder="€ 20.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="variants"
              render={() => (
                <FormItem>
                  <FormControl>
                    <VariantManager
                      variants={form.watch("variants")}
                      onChange={(variants) => form.setValue("variants", variants)}
                      hasVariants={form.watch("hasVariants")}
                      onHasVariantsChange={(hasVariants) => form.setValue("hasVariants", hasVariants)}
                      basePrice={form.watch("price")}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {!isMobile && <Separator orientation="vertical" />}

          <div className={cn(isMobile ? "w-full" : "w-80", "flex flex-col justify-between")}>
            <div className="space-y-6 mb-6">
              <p className="scroll-m-20 font-semibold">Status</p>
              <FormField
                control={form.control!}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel hidden>Status</FormLabel>
                    <FormControl>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <p className="scroll-m-20 font-semibold">Publishing</p>
              <FormField
                control={form.control}
                name="channels"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sales channels</FormLabel>
                    <FormControl>
                      <div className="mt-1 space-y-1">
                        {[{ value: "online", label: "Online Store" }].map((opt) => (
                          <div key={opt.value} className="flex items-center">
                            <Checkbox
                              checked={field.value.includes(opt.value)}
                              onCheckedChange={(checked) => {
                                const newArr = checked
                                  ? [...field.value, opt.value]
                                  : field.value.filter((v) => v !== opt.value);
                                field.onChange(newArr);
                              }}
                            />
                            <FormLabel className="ml-2">{opt.label}</FormLabel>
                          </div>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <p className="scroll-m-20 font-semibold">Product Organisation</p>
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product type</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. T-shirt" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button type="submit" className="w-full">
              {isSubmitting ? "Saving..." : isEditMode ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
