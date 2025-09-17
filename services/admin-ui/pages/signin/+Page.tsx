"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OTPForm } from "@/components/auth/otp-form";

export { Page };

const Page = () => {
  return (
    <div className="min-h-screen bg-white">
      <div className="flex flex-col items-center pt-8 px-6">
        <div className="text-3xl font-bold text-blue-800 tracking-[-0.08em] mb-8">
          l<span className="tracking-[-0.22em] ml-0.5 mr-[0.13em]">oo</span>
          pmar
          <span className="ml-0.5">t</span>
        </div>

        <Card className="w-[350px] border-none">
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>
              Enter your email below to login to your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OTPForm 
              submitButtonText="Sign In"
              emailPlaceholder="Enter your email"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
