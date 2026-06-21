import { useState } from "react";
import { Globe, Languages, Check, ChevronsUpDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
  CommandGroup,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import {
  usePreferences,
  REGIONS,
  LANGUAGES,
} from "@/hooks/use-preferences";

export function PreferencesSelector() {
  const { region, language, setRegion, setLanguage } = usePreferences();
  const [open, setOpen] = useState(false);

  const currentRegion = REGIONS.find((r) => r.code === region);

  return (
    <div className="flex items-center gap-2" data-testid="preferences-selector">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="h-9 w-auto gap-1.5 border-transparent bg-muted/50 font-mono text-xs inline-flex items-center justify-between rounded-md px-3 py-2 text-sm ring-offset-background hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="select-region"
          >
            <Globe className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="truncate max-w-[140px]">
              {currentRegion?.label ?? "United States"}
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-0" align="end">
          <Command
            filter={(value, search, keywords) => {
              const hay = (value + " " + (keywords?.join(" ") ?? "")).toLowerCase();
              return hay.includes(search.toLowerCase()) ? 1 : 0;
            }}
          >
            <CommandInput placeholder="Search countries…" />
            <CommandList>
              <CommandEmpty>No country found.</CommandEmpty>
              <CommandGroup>
                {REGIONS.map((r) => (
                  <CommandItem
                    key={r.code}
                    value={r.label}
                    keywords={[r.code]}
                    onSelect={() => {
                      setRegion(r.code);
                      setOpen(false);
                    }}
                    data-testid={`option-region-${r.code}`}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        region === r.code ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="text-sm">{r.label}</span>
                    <span className="ml-auto text-xs font-mono text-muted-foreground">
                      {r.code}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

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
