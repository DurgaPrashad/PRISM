import "@fontsource-variable/ibm-plex-sans";
import "@fontsource/ibm-plex-mono";
import "./globals.css";
import type { Metadata } from "next";
import { StoreProvider } from "@/components/store";
import { Footer, Header } from "@/components/ui";

export const metadata: Metadata = {
  title: "PRISM: human activity understanding and procedural error detection using Vision Transformers",
  description: "Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT). PRISM recognizes the steps of a procedure in video and flags omitted, out-of-order, repeated and wrong actions.",
  icons: { icon: "/icon.svg" },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><StoreProvider><Header />{children}<Footer /></StoreProvider></body></html>;
}
