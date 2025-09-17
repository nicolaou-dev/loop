import { UseFormReturn } from "react-hook-form";
import { CheckoutForm } from "@/lib/checkout-schemas";

interface AddressFormProps {
  title?: string;
  disabled?: boolean;
  className?: string;
  form: UseFormReturn<CheckoutForm>;
}

export function AddressForm({
  title = "Deliver To",
  disabled = false,
  className = "",
  form,
}: AddressFormProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className={className}>
      <div className="text-gray-500 mb-2 font-medium">{title}</div>
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label htmlFor="name" className="sr-only">
            Name
          </label>
          <input
            type="text"
            id="name"
            {...register("name")}
            disabled={disabled}
            className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
              errors.name ? "border-red-300" : "border-gray-200"
            }`}
            placeholder="Name"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="line1" className="sr-only">
            Address Line 1
          </label>
          <input
            type="text"
            id="line1"
            {...register("line1")}
            disabled={disabled}
            className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
              errors.line1 ? "border-red-300" : "border-gray-200"
            }`}
            placeholder="Address Line 1"
          />
          {errors.line1 && (
            <p className="mt-1 text-sm text-red-600">{errors.line1.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="line2" className="sr-only">
            Address Line 2 (Optional)
          </label>
          <input
            type="text"
            id="line2"
            {...register("line2")}
            disabled={disabled}
            className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
              errors.line2 ? "border-red-300" : "border-gray-200"
            }`}
            placeholder="Address Line 2 (Optional)"
          />
          {errors.line2 && (
            <p className="mt-1 text-sm text-red-600">{errors.line2.message}</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="city" className="sr-only">
              City
            </label>
            <input
              type="text"
              id="city"
              {...register("city")}
              disabled={disabled}
              className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
                errors.city ? "border-red-300" : "border-gray-200"
              }`}
              placeholder="City"
            />
            {errors.city && (
              <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="postalCode" className="sr-only">
              Postal Code
            </label>
            <input
              type="text"
              id="postalCode"
              {...register("postalCode")}
              disabled={disabled}
              className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
                errors.postalCode ? "border-red-300" : "border-gray-200"
              }`}
              placeholder="Postal Code"
            />
            {errors.postalCode && (
              <p className="mt-1 text-sm text-red-600">
                {errors.postalCode.message}
              </p>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="country" className="sr-only">
            Country
          </label>
          <input
            id="country"
            type="text"
            {...register("country")}
            className="bg-white w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={true}
            value="Cyprus"
          />
        </div>
        <div>
          <label htmlFor="phone" className="sr-only">
            Mobile Phone
          </label>
          <input
            type="tel"
            id="phone"
            {...register("phone")}
            disabled={disabled}
            className={`bg-white w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
              errors.phone ? "border-red-300" : "border-gray-200"
            }`}
            placeholder="Mobile Phone"
          />
          {errors.phone && (
            <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
