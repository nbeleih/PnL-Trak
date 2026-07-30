"use client"

import * as React from "react"
import { Autocomplete } from "@base-ui/react/autocomplete"
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type TagComboboxProps = {
  /**
   * Form field name. This submits the current text exactly like a plain
   * `<input>`, so server actions read it unchanged — the value is always what's
   * in the box, whether the user picked an option or typed a brand-new one.
   */
  name: string
  id?: string
  /** Names to choose from — setups or strategies, including knowledge-base ones. */
  options: string[]
  defaultValue?: string
  placeholder?: string
  maxLength?: number
  className?: string
}

/**
 * A single-value picker that lets the user choose one of their existing
 * setups/strategies from a dropdown OR type a new name. Built on Base UI's
 * Autocomplete, whose input value is the value, so "type something new" is the
 * natural default and nothing the user types is ever lost.
 */
export function TagCombobox({
  name,
  id,
  options,
  defaultValue = "",
  placeholder,
  maxLength = 80,
  className,
}: TagComboboxProps) {
  const [text, setText] = React.useState(defaultValue)
  const trimmed = text.trim()

  return (
    <Autocomplete.Root
      items={options}
      value={text}
      onValueChange={setText}
      openOnInputClick
      // Show the whole list when the box is empty or already holds one of the
      // options — so opening it on an existing trade browses every setup, not
      // just the current one. Filter only while the user is typing something
      // that isn't yet an exact match.
      filter={(item, query) => {
        const q = query.trim().toLowerCase()
        if (q === "") return true
        if (options.some((option) => option.toLowerCase() === q)) return true
        return item.toLowerCase().includes(q)
      }}
    >
      {/* The one field the form submits; the visible input carries no name. */}
      <input type="hidden" name={name} value={text} />

      <Autocomplete.InputGroup
        className={cn(
          "flex h-8 w-full items-center rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30",
          className
        )}
      >
        <Autocomplete.Input
          id={id}
          maxLength={maxLength}
          placeholder={placeholder}
          className="h-full w-full min-w-0 flex-1 rounded-lg bg-transparent px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
        {text ? (
          <Autocomplete.Clear
            aria-label="Clear"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
          >
            <XIcon className="size-4" />
          </Autocomplete.Clear>
        ) : null}
        <Autocomplete.Trigger
          aria-label="Show options"
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDownIcon className="size-4" />
        </Autocomplete.Trigger>
      </Autocomplete.InputGroup>

      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="isolate z-50">
          <Autocomplete.Popup className="max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <Autocomplete.Empty className="px-2 py-3 text-center text-sm text-muted-foreground">
              {trimmed
                ? `Keep typing to add “${trimmed}” as a new one.`
                : "No options yet — type to add one."}
            </Autocomplete.Empty>
            <Autocomplete.List>
              {(item: string) => (
                <Autocomplete.Item
                  key={item}
                  value={item}
                  className="relative flex cursor-default items-center gap-2 rounded-md py-1.5 pr-2 pl-2.5 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <span className="flex-1 truncate">{item}</span>
                  {item.toLowerCase() === trimmed.toLowerCase() ? (
                    <CheckIcon className="size-4 shrink-0" />
                  ) : null}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
