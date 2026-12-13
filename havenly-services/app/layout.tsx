import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Havenly Services | Quality home services, on demand",
  description: "Book trusted home cleaning, repairs and home services across the UK, Dubai and Bahrain."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}