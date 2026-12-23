"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import type { Analysis } from "@/lib/types";

type Store = {
  analysis: Analysis | null; setAnalysis: (a: Analysis | null) => void;
  video: string | null; setVideo: (v: string | null) => void;
  worker: React.RefObject<Worker | null>;
  live: boolean; setLive: (b: boolean) => void;
};
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const worker = useRef<Worker | null>(null);
  return <Ctx.Provider value={{ analysis, setAnalysis, video, setVideo, worker, live, setLive }}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx)!;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
