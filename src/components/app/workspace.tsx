"use client";
import { createContext, useContext } from "react";
import type { State } from "@/lib/db";

export type Workspace = { s: State; update: (f: (s: State) => State) => void; now: number; setCrumb: (c: string | null) => void; openPalette: () => void };
export const WorkspaceCtx = createContext<Workspace | null>(null);
export function useWorkspace() {
  const v = useContext(WorkspaceCtx);
  if (!v) throw new Error("useWorkspace outside the app shell");
  return v;
}
