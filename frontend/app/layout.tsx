import "@fontsource-variable/ibm-plex-sans";
import "@fontsource/ibm-plex-mono";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import type { Metadata } from "next";
import { StoreProvider } from "@/components/store";
import { Footer, Header } from "@/components/ui";

export const metadata: Metadata = {
  title: "PRISM: teach by showing. Free video check for step-by-step tasks",
  description: "Show how a task is done and AI points out skipped, swapped or repeated steps. Free, private, in your browser. Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT). PRISM recognizes the steps of a procedure in video and flags omitted, out-of-order, repeated and wrong actions.",
  icons: { icon: "/icon.svg" },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" /></head><body><StoreProvider><Header />{children}<Footer /></StoreProvider></body></html>;
}
