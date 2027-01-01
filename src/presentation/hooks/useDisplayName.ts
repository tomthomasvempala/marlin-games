import { useCallback, useState } from "react";
import { MAX_DISPLAY_NAME_LENGTH } from "@/domain";

const STORAGE_KEY = "marlin-games:display-name"; // Internal key; kept so saved names survive the rename to Destiny Games.

function readStoredName(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** The name this device uses for online rooms, remembered across visits. */
export function useDisplayName(): [string, (name: string) => void] {
  const [name, setNameState] = useState(readStoredName);

  const setName = useCallback((next: string) => {
    const value = next.slice(0, MAX_DISPLAY_NAME_LENGTH);
    setNameState(value);
    try {
      localStorage.setItem(STORAGE_KEY, value.trim());
    } catch {
      // Storage can be unavailable (e.g. private browsing); keep it in memory.
    }
  }, []);

  return [name, setName];
}
