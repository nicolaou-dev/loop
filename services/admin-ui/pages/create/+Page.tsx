"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTransition } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { authClient } from "@/lib/auth-client";
import { createShop } from "@/api/shops";
import { RequireAuth } from "@/components/RequireAuth";

export { Page };

const formSchema = z.object({
  shopname: z.string().min(2).max(50),
  phone: z.string().optional().refine((val) => {
    if (!val) return true; // Optional field
    return /^[0-9]{8}$/.test(val);
  }, {
    message: "Phone number must be exactly 8 digits"
  }),
});

const Page = () => {
  const [isPending, startTransition] = useTransition();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      shopname: "",
      phone: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    startTransition(async () => {
      try {
        // Get current user session to get user ID
        const session = await authClient.getSession();
        if (!session.data?.user?.id) {
          form.setError("root", {
            type: "server", 
            message: "You must be logged in to create a shop.",
          });
          return;
        }

        // Create shop using our shop service
        const shop = await createShop(
          values.shopname,
          session.data.user.id,
          values.phone || undefined
        );
        
        // Redirect to the created shop
        if (shop) {
          window.location.href = `/${shop.slug}`;
        }
      } catch (error) {
        form.setError("root", {
          type: "server",
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        });
      }
    });
  }

  const errors = form.formState.errors;

  return (
    <RequireAuth>
      <div className="flex h-screen items-center justify-center">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {errors.root && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}
            <Card className="w-[350px]">
              <CardHeader>
                <CardTitle>Create a new shop</CardTitle>
                <CardDescription>What would you like to name your shop?</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="shopname"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shop Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Name of your shop" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="12345678" {...field} />
                      </FormControl>
                      <FormMessage />
                      <p className="text-sm text-muted-foreground">
                        8-digit Cypriot phone number (without +357)
                      </p>
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button type="submit">{isPending ? "Creating..." : "Create"}</Button>
              </CardFooter>
            </Card>
          </form>
        </Form>
      </div>
    </RequireAuth>
  );
};
