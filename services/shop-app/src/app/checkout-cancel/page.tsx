import { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { XCircle, ArrowLeft, ShoppingCart } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Checkout Cancelled - LoopMart",
  description: "Your checkout was cancelled",
};

interface CheckoutCancelPageProps {
  searchParams: Promise<{
    shop?: string;
  }>;
}

export default async function CheckoutCancelPage({ 
  searchParams 
}: CheckoutCancelPageProps) {
  const params = await searchParams;
  const shopSlug = params.shop;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto text-center">
          {/* Cancel Icon */}
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="h-10 w-10 text-orange-600" />
          </div>

          {/* Main Message */}
          <h1 className="text-3xl font-bold mb-4">Checkout Cancelled</h1>
          <p className="text-lg text-muted-foreground mb-8">
            No worries! Your items are still in your cart.
          </p>

          {/* Action Buttons */}
          <div className="space-y-4">
            <Button asChild size="lg" className="w-full">
              <Link href="/cart">
                <ShoppingCart className="h-5 w-5 mr-2" />
                Return to Cart
              </Link>
            </Button>
            
            {shopSlug && (
              <Button variant="outline" asChild className="w-full">
                <Link href={`/s/${shopSlug}`}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Continue Shopping
                </Link>
              </Button>
            )}

            <Button variant="ghost" asChild className="w-full">
              <Link href="/">
                Browse All Shops
              </Link>
            </Button>
          </div>

          {/* Help Text */}
          <div className="mt-12 p-6 bg-muted/30 rounded-lg">
            <h3 className="font-semibold mb-4">Need help?</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>• Your cart items are saved and ready when you return</p>
              <p>• Payment is only processed after successful checkout</p>
              <p>• Contact support if you experienced any issues</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}