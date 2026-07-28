"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  deleteProviderConnection,
  saveProviderKey,
  setChatModel,
  setDefaultProvider,
  testProviderConnection,
  updateAiIncludeNotes,
  type IntegrationActionState,
} from "@/lib/integrations/actions";
import type { ModelOption } from "@/lib/ai/models";
import {
  PROVIDER_LABELS,
  type AiProviderName,
} from "@/lib/ai/providers.shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

const initialState: IntegrationActionState = { error: null };

type Connection = {
  provider: string;
  key_hint: string;
  chat_model: string | null;
  is_default: boolean;
  last_verified_at: string | null;
};

type Props = {
  connections: Connection[];
  modelOptions: Record<AiProviderName, ModelOption[] | null>;
  envFallback: Record<AiProviderName, boolean>;
  aiIncludeNotes: boolean;
};

function ProviderCard({
  provider,
  connection,
  models,
  envFallback,
}: {
  provider: AiProviderName;
  connection: Connection | undefined;
  models: ModelOption[] | null;
  envFallback: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prev: IntegrationActionState, formData: FormData) => {
      const result = await saveProviderKey(prev, formData);
      if (!result.error) {
        formRef.current?.reset();
        toast.success(result.ok);
      }
      return result;
    },
    initialState
  );
  const [busy, startTransition] = useTransition();

  function run(action: () => Promise<IntegrationActionState>) {
    startTransition(async () => {
      const result = await action();
      // Provider errors tell the user where to go to fix it, so give them
      // longer than the default to read it before the toast dismisses.
      if (result.error) toast.error(result.error, { duration: 10000 });
      else if (result.ok) toast.success(result.ok);
    });
  }

  const modelItems = models
    ? Object.fromEntries(models.map((m) => [m.id, m.label]))
    : null;
  const currentModel = connection?.chat_model ?? undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {PROVIDER_LABELS[provider]}
          {connection?.is_default ? <Badge>Default</Badge> : null}
          {connection?.last_verified_at ? (
            <Badge variant="secondary">Verified</Badge>
          ) : null}
        </CardTitle>
        <CardDescription>
          {connection
            ? `Key ${connection.key_hint}`
            : envFallback
              ? "No personal key — using the app-managed key."
              : "No key configured."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {connection ? (
          <div className="space-y-2">
            <Label htmlFor={`${provider}-model`}>Chat model</Label>
            {modelItems ? (
              <Select
                items={modelItems}
                value={
                  currentModel && modelItems[currentModel]
                    ? currentModel
                    : undefined
                }
                onValueChange={(value) => {
                  if (value && value !== currentModel) {
                    run(() => setChatModel(provider, value));
                  }
                }}
                disabled={busy}
              >
                <SelectTrigger id={`${provider}-model`} className="w-full">
                  <SelectValue placeholder="Choose a model" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {Object.entries(modelItems).map(([id, label]) => (
                    <SelectItem key={id} value={id}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                Couldn&apos;t load this key&apos;s models from{" "}
                {PROVIDER_LABELS[provider]} — the key may be invalid or expired.
                Currently set to{" "}
                <span className="font-medium">{currentModel ?? "—"}</span>.
                Replace the key below to refresh.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Only models this key can actually use are listed.
            </p>
          </div>
        ) : null}

        <form ref={formRef} action={formAction} className="space-y-3">
          <input type="hidden" name="provider" value={provider} />
          <div className="space-y-2">
            <Label htmlFor={`${provider}-key`}>
              {connection ? "Replace API key" : "API key"}
            </Label>
            <Input
              id={`${provider}-key`}
              name="apiKey"
              type="password"
              autoComplete="off"
              required
              minLength={20}
              placeholder={provider === "openai" ? "sk-…" : "sk-ant-…"}
            />
            <p className="text-xs text-muted-foreground">
              The key is verified with {PROVIDER_LABELS[provider]} before
              saving.
            </p>
          </div>
          {state.error ? (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          ) : null}
          <Button type="submit" size="sm" disabled={pending}>
            {pending
              ? "Verifying…"
              : connection
                ? "Replace key"
                : "Verify & save key"}
          </Button>
        </form>

        {connection ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => run(() => testProviderConnection(provider))}
            >
              {busy ? "Working…" : "Test connection"}
            </Button>
            {!connection.is_default ? (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => run(() => setDefaultProvider(provider))}
              >
                Make default
              </Button>
            ) : null}
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => run(() => deleteProviderConnection(provider))}
            >
              Remove
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function IntegrationsManager({
  connections,
  modelOptions,
  envFallback,
  aiIncludeNotes,
}: Props) {
  const [includeNotes, setIncludeNotes] = useState(aiIncludeNotes);
  const [, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      {(["anthropic", "openai"] as const).map((provider) => (
        <ProviderCard
          key={provider}
          provider={provider}
          connection={connections.find((c) => c.provider === provider)}
          models={modelOptions[provider]}
          envFallback={envFallback[provider]}
        />
      ))}

      <div className="flex items-center justify-between rounded-xl border p-4">
        <div>
          <Label htmlFor="ai-include-notes">Share note text with the AI</Label>
          <p className="text-xs text-muted-foreground">
            Off = the AI sees stats and metadata only, never your written
            notes.
          </p>
        </div>
        <Switch
          id="ai-include-notes"
          checked={includeNotes}
          onCheckedChange={(checked) => {
            setIncludeNotes(checked);
            startTransition(async () => {
              const result = await updateAiIncludeNotes(checked);
              if (result.error) {
                setIncludeNotes(!checked);
                toast.error(result.error);
              }
            });
          }}
        />
      </div>
    </div>
  );
}
