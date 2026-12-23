"use client";

import { createContext, useContext } from "react";

export const ChristmasEditingContext = createContext<{
  register: () => () => void;
  conflicted: boolean;
  downloadCurrent: () => void;
}>({ register: () => () => {}, conflicted: false, downloadCurrent: () => {} });

export function useChristmasEditing() {
  return useContext(ChristmasEditingContext);
}
