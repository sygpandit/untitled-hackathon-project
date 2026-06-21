import React, { createContext, useContext, useEffect, useState } from "react";

export interface Region {
  code: string;
  label: string;
}

export interface Language {
  code: string;
  label: string;
}

import { COUNTRIES } from "@/lib/countries";

export const REGIONS: Region[] = COUNTRIES;

export const LANGUAGES: Language[] = [
  { code: "English", label: "English" },
  { code: "Spanish", label: "Español" },
  { code: "French", label: "Français" },
  { code: "German", label: "Deutsch" },
  { code: "Portuguese", label: "Português" },
  { code: "Italian", label: "Italiano" },
  { code: "Japanese", label: "日本語" },
  { code: "Korean", label: "한국어" },
  { code: "Hindi", label: "हिन्दी" },
];

const REGION_KEY = "digdeep:region";
const LANGUAGE_KEY = "digdeep:language";

interface PreferencesValue {
  region: string;
  language: string;
  setRegion: (code: string) => void;
  setLanguage: (code: string) => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

function readStored(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegionState] = useState<string>(() =>
    readStored(REGION_KEY, "US"),
  );
  const [language, setLanguageState] = useState<string>(() =>
    readStored(LANGUAGE_KEY, "English"),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(REGION_KEY, region);
    } catch {
      /* ignore */
    }
  }, [region]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      /* ignore */
    }
  }, [language]);

  return (
    <PreferencesContext.Provider
      value={{
        region,
        language,
        setRegion: setRegionState,
        setLanguage: setLanguageState,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return ctx;
}
