import type { Metadata } from "next";
import "./globals.css";
import HavenlyChatWidget from "@/components/HavenlyChatWidget";

export const metadata: Metadata = {
  title: "Havenly Services | Quality home services, on demand",
  description: "Discover home cleaning, repairs and home services launching in Bedford, England."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<HavenlyChatWidget /></body></html>;
}