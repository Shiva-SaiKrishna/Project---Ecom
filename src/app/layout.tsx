import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Chatbot from "@/components/layout/Chatbot";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Srinivasa Computers | No. 1 Cash Handling Products",
  description:
    "Count Your Cash With Ease. Premium industrial cash-handling machines and laptop accessories shop in Pragati Nagar, Nizamabad.",
};

import { CartProvider } from "@/context/CartContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased overflow-x-hidden w-full max-w-[100vw]`}>
      <body
        className="min-h-full flex flex-col font-sans overflow-x-hidden w-full max-w-[100vw]"
        suppressHydrationWarning
      >
        <CartProvider>
          <div className="relative flex flex-col min-h-screen w-full max-w-[100vw] overflow-x-hidden">
            <Navbar />
            <main className="flex-grow flex flex-col">{children}</main>
            <Footer />
            <Chatbot />
          </div>
        </CartProvider>
      </body>
    </html>
  );
}
