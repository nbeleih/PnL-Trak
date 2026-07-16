"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";

import {
  knowledgeEntryTypeLabels,
  knowledgeEntryTypeValues,
} from "@/lib/knowledge/schema";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type Props = {
  defaults: { type: string; q: string; archived: boolean };
};

export function KnowledgeFiltersBar({ defaults }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [q, setQ] = useState(defaults.q);

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value && value !== "all" && value !== "0") params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="search"
        aria-label="Search entries"
        placeholder="Search…"
        value={q}
        className="h-9 w-44"
        onChange={(e) => {
          setQ(e.target.value);
          const value = e.target.value.trim();
          clearTimeout(debounce.current);
          debounce.current = setTimeout(() => setParam("q", value), 300);
        }}
      />
      <Select
        items={{ all: "All types", ...knowledgeEntryTypeLabels }}
        defaultValue={defaults.type}
        onValueChange={(v) => setParam("type", v ?? "all")}
      >
        <SelectTrigger className="h-9 w-44" aria-label="Filter by type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          {knowledgeEntryTypeValues.map((t) => (
            <SelectItem key={t} value={t}>
              {knowledgeEntryTypeLabels[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <Switch
          checked={defaults.archived}
          onCheckedChange={(checked) => setParam("archived", checked ? "1" : "0")}
          aria-label="Show archived entries"
        />
        Archived
      </label>
    </div>
  );
}
