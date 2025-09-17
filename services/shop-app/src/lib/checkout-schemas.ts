import { z } from "zod";

// Email validation schema
export const emailSchema = z
  .string()
  .min(1, "Email is required")
  .email("Please enter a valid email address");

// Phone validation schema - supporting various formats
export const phoneSchema = z
  .string()
  .min(1, "Phone number is required")
  .regex(/^[\d\s\-\+\(\)]+$/, "Please enter a valid phone number")
  .refine(
    (phone) => phone.replace(/\D/g, "").length >= 8,
    "Phone number must be at least 8 digits",
  );

// Name validation schemas
export const nameSchema = z
  .string()
  .min(1, "First name is required")
  .min(2, "First name must be at least 2 characters")
  .regex(/^[A-Za-z\s\-']+$/, "Please enter a valid first name");

// Address validation schemas
export const addressLine1Schema = z
  .string()
  .min(1, "Address is required")
  .min(5, "Address must be at least 5 characters");

export const addressLine2Schema = z.string().optional();

export const citySchema = z
  .string()
  .min(1, "City is required")
  .min(2, "City must be at least 2 characters");

export const postalCodeSchema = z
  .string()
  .min(1, "Postal code is required")
  .regex(/^\d{4}$/, "Please enter a valid Cyprus postal code (4 digits)");

export const countrySchema = z
  .string()
  .min(1, "Country is required")
  .default("CY");

// Complete address schema
export const addressSchema = z.object({
  name: nameSchema,
  line1: addressLine1Schema,
  line2: addressLine2Schema,
  city: citySchema,
  postalCode: postalCodeSchema,
  country: countrySchema,
  phone: phoneSchema,
});

// Address selection schema (for existing addresses)
export const addressSelectionSchema = z.object({
  addressId: z.string().min(1, "Please select an address"),
});

// Payment method selection schema
export const paymentMethodSelectionSchema = z.object({
  paymentMethodId: z.string().min(1, "Please select a payment method"),
});

// Contact information schema
export const contactSchema = z.object({
  email: emailSchema,
});

// Complete checkout form schema - supporting both new and existing addresses/payment methods
export const checkoutFormSchema = z
  .object({
    // Contact information
    email: emailSchema,

    // Address information - either select existing or provide new
    addressId: z.string().optional(),

    // New address fields (required when addressId is not provided or is "new")
    name: z.string().optional(),
    line1: z.string().optional(),
    line2: z.string().optional(),
    city: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional(),
    phone: z.string().optional(),

    // Payment method selection
    paymentMethodId: z.string().optional(),

    // Shipping method selection
    shippingMethodId: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // If addressId is not provided or is "new", validate new address fields
    if (!data.addressId || data.addressId === "new") {
      if (!data.name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "First name is required",
          path: ["name"],
        });
      } else if (data.name.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "First name must be at least 2 characters",
          path: ["name"],
        });
      } else if (!/^[A-Za-z\s\-']+$/.test(data.name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a valid first name",
          path: ["name"],
        });
      }

      if (!data.line1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Address is required",
          path: ["line1"],
        });
      } else if (data.line1.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Address must be at least 5 characters",
          path: ["line1"],
        });
      }

      if (!data.city) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "City is required",
          path: ["city"],
        });
      } else if (data.city.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "City must be at least 2 characters",
          path: ["city"],
        });
      }

      if (!data.postalCode) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Postal code is required",
          path: ["postalCode"],
        });
      } else if (!/^\d{4}$/.test(data.postalCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a valid Cyprus postal code (4 digits)",
          path: ["postalCode"],
        });
      }

      if (!data.phone) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Phone number is required",
          path: ["phone"],
        });
      } else if (!/^[\d\s\-\+\(\)]+$/.test(data.phone)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a valid phone number",
          path: ["phone"],
        });
      } else if (data.phone.replace(/\D/g, "").length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Phone number must be at least 8 digits",
          path: ["phone"],
        });
      }
    }
  });

// TypeScript types derived from schemas
export type EmailForm = z.infer<typeof emailSchema>;
export type ContactForm = z.infer<typeof contactSchema>;
export type AddressForm = z.infer<typeof addressSchema>;
export type AddressSelectionForm = z.infer<typeof addressSelectionSchema>;
export type PaymentMethodSelectionForm = z.infer<
  typeof paymentMethodSelectionSchema
>;
export type CheckoutForm = z.infer<typeof checkoutFormSchema>;

// Utility function to validate checkout form data
export function validateCheckoutForm(
  data: unknown,
):
  | { success: true; data: CheckoutForm }
  | { success: false; errors: z.ZodError } {
  const result = checkoutFormSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: result.error };
}

// Utility function to get form errors in a more usable format
export function getFormErrors(errors: z.ZodError): Record<string, string> {
  const formErrors: Record<string, string> = {};
  errors.issues.forEach((issue) => {
    const path = issue.path.join(".");
    formErrors[path] = issue.message;
  });
  return formErrors;
}

