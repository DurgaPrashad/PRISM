import "@fontsource-variable/ibm-plex-sans";
import "@fontsource/ibm-plex-mono";
import "./globals.css";
import type { Metadata } from "next";
import { StoreProvider } from "@/components/store";
import { Footer, Header } from "@/components/ui";

export const metadata: Metadata = {
  title: "PRISM: human activity understanding and procedural error detection",
  description: "Explainable vision transformer that recognizes the steps of a procedure in video and flags missing, repeated, out-of-order and badly executed steps.",
  icons: { icon: "/icon.svg" },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><StoreProvider><Header />{children}<Footer /></StoreProvider></body></html>;
}
