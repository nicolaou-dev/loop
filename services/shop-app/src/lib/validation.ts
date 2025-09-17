import { validateCheckoutForm as validateWithZod, CheckoutForm } from "./checkout-schemas";

export interface ValidationError {
  field: string;
  message: string;
}

// Legacy function for backward compatibility - converts FormData to object and uses Zod validation
export function validateCheckoutForm(formData: FormData): ValidationError[] {
  // Convert FormData to plain object
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    data[key] = value as string;
  }

  // Use Zod validation
  const result = validateWithZod(data);
  
  if (result.success) {
    return [];
  }

  // Convert Zod errors to legacy format
  const errors: ValidationError[] = [];
  result.errors.issues.forEach((issue) => {
    const field = issue.path.join(".");
    errors.push({ field, message: issue.message });
  });

  return errors;
}

// New function that returns typed data
export function validateCheckoutFormTyped(data: unknown): { success: true; data: CheckoutForm } | { success: false; errors: ValidationError[] } {
  const result = validateWithZod(data);
  
  if (result.success) {
    return { success: true, data: result.data };
  }

  // Convert Zod errors to legacy format
  const errors: ValidationError[] = [];
  result.errors.issues.forEach((issue) => {
    const field = issue.path.join(".");
    errors.push({ field, message: issue.message });
  });

  return { success: false, errors };
}

// Utility function to convert FormData to typed object
export function formDataToObject(formData: FormData): Record<string, string> {
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    data[key] = value as string;
  }
  return data;
}