"use client";

import { useSyncExternalStore } from "react";
import { christmasStore, getChristmasServerSnapshot } from "@/lib/christmas/store";

export function useChristmas() {
  const snapshot = useSyncExternalStore(christmasStore.subscribe, christmasStore.getSnapshot, getChristmasServerSnapshot);
  return { snapshot, saveEdition: christmasStore.saveEdition, restore: christmasStore.restore };
}
