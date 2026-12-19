"use client";

import { useState, useSyncExternalStore } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SymbolPicker } from "@/components/settings/symbol-picker";
import { resolveUserSymbols } from "@/lib/trades/symbols";

const COMMON_CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF"];

const subscribeNever = () => () => {};
const getDeviceTimezone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || null;

type Props = {
  defaults: {
    displayName: string;
    timezone: string;
    defaultCurrency: string;
    weekStartsOn: "monday" | "sunday" | "saturday";
    showWeekends: boolean;
    /** Only needed by forms that render the instrument picker. */
    symbols?: string[];
  };
  /** When true, an unset timezone is auto-filled from the device. */
  detectTimezone?: boolean;
  /** The calendar page owns this toggle now; onboarding still shows it. */
  showWeekendToggle?: boolean;
  /** Onboarding leaves the instrument list on its defaults; settings edits it. */
  showSymbolPicker?: boolean;
};

export function PreferencesFields({
  defaults,
  detectTimezone,
  showWeekendToggle = true,
  showSymbolPicker = false,
}: Props) {
  const [pickedTimezone, setPickedTimezone] = useState<string | null>(null);
  // Null during the server render, where the device is unknown.
  const deviceTimezone = useSyncExternalStore(
    subscribeNever,
    getDeviceTimezone,
    () => null
  );
  const detectedTimezone =
    detectTimezone && defaults.timezone === "UTC" ? deviceTimezone : null;
  const timezone = pickedTimezone ?? detectedTimezone ?? defaults.timezone;
  const [showWeekends, setShowWeekends] = useState(defaults.showWeekends);
  const timezones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : [defaults.timezone];

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          name="displayName"
          required
          maxLength={80}
          defaultValue={defaults.displayName}
          placeholder="How should we greet you?"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="timezone">Timezone</Label>
        <Select
          name="timezone"
          value={timezone}
          onValueChange={(value) => {
            if (value) setPickedTimezone(value);
          }}
        >
          <SelectTrigger id="timezone" className="w-full">
            <SelectValue placeholder="Select timezone" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {timezones.map((tz) => (
              <SelectItem key={tz} value={tz}>
                {tz.replaceAll("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Used to resolve trade dates and “yesterday”-style entries.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="defaultCurrency">Currency</Label>
          <Select name="defaultCurrency" defaultValue={defaults.defaultCurrency}>
            <SelectTrigger id="defaultCurrency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COMMON_CURRENCIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="weekStartsOn">Week starts on</Label>
          <Select
            name="weekStartsOn"
            items={{ monday: "Monday", sunday: "Sunday", saturday: "Saturday" }}
            defaultValue={defaults.weekStartsOn}
          >
            <SelectTrigger id="weekStartsOn" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monday">Monday</SelectItem>
              <SelectItem value="sunday">Sunday</SelectItem>
              <SelectItem value="saturday">Saturday</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {showSymbolPicker ? <SymbolPicker defaults={resolveUserSymbols(defaults.symbols)} /> : null}

      {showWeekendToggle ? (
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <Label htmlFor="showWeekends">Show weekends</Label>
            <p className="text-xs text-muted-foreground">
              Display Saturday and Sunday on the calendar.
            </p>
          </div>
          <input type="hidden" name="weekendFieldPresent" value="1" />
          <Switch
            id="showWeekends"
            name="showWeekends"
            checked={showWeekends}
            onCheckedChange={setShowWeekends}
          />
        </div>
      ) : null}
    </>
  );
}
