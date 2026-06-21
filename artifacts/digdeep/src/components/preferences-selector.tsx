import { Globe, Languages } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  usePreferences,
  REGIONS,
  LANGUAGES,
} from "@/hooks/use-preferences";

export function PreferencesSelector() {
  const { region, language, setRegion, setLanguage } = usePreferences();

  return (
    <div className="flex items-center gap-2" data-testid="preferences-selector">
      <Select value={region} onValueChange={setRegion}>
        <SelectTrigger
          className="h-9 w-auto gap-1.5 border-transparent bg-muted/50 font-mono text-xs"
          data-testid="select-region"
        >
          <Globe className="h-3.5 w-3.5 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {REGIONS.map((r) => (
            <SelectItem
              key={r.code}
              value={r.code}
              data-testid={`option-region-${r.code}`}
            >
              {r.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={language} onValueChange={setLanguage}>
        <SelectTrigger
          className="h-9 w-auto gap-1.5 border-transparent bg-muted/50 font-mono text-xs"
          data-testid="select-language"
        >
          <Languages className="h-3.5 w-3.5 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LANGUAGES.map((l) => (
            <SelectItem
              key={l.code}
              value={l.code}
              data-testid={`option-language-${l.code}`}
            >
              {l.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
