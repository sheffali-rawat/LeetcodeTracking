import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Recall • LeetCode review",
  description: "A daily concept-recall quiz built from your solved LeetCode problems.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
