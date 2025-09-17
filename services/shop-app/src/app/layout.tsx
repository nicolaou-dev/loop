import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Comfortaa } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { FloatingNav } from "@/components/floating-nav";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const comfortaa = Comfortaa({
  variable: "--font-comfortaa",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LoopMart - Shop Amazing Stores",
  description: "Discover and shop from amazing stores on LoopMart",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${comfortaa.variable} antialiased`}
      >
        <AuthProvider>
          {children}
          <FloatingNav />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
