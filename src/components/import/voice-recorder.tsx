"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, RotateCcw, Square } from "lucide-react";
import { toast } from "sonner";

import { MAX_AUDIO_BYTES, MAX_RECORDING_SECONDS } from "@/lib/ai/audio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Records the user's voice and hands back a transcript.
 *
 * Owns the microphone and the upload; the transcript goes to the parent,
 * which owns the text. Nothing here writes to the textarea directly.
 */

/**
 * Ordered by preference. webm/opus is smallest and most widely supported;
 * audio/mp4 is last because it is Safari's *only* option — iOS Safari's
 * MediaRecorder supports nothing else.
 */
const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/ogg",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
];

/**
 * `undefined` is a valid outcome meaning "let the browser pick its default",
 * not a failure — only a missing MediaRecorder means recording is off the
 * table.
 */
function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  if (typeof MediaRecorder.isTypeSupported !== "function") return undefined;
  return PREFERRED_MIME_TYPES.find((type) =>
    MediaRecorder.isTypeSupported(type)
  );
}

/** Anything under this is a mis-tap, not a recording. */
const MIN_AUDIO_BYTES = 2_000;

function formatElapsed(ms: number): string {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function describeMicError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      // Worth the extra sentence: once denied, getUserMedia rejects
      // instantly on every later call with no prompt, so the button looks
      // broken unless we say where the setting lives.
      return "Microphone access is blocked. Your browser remembers this choice — allow the microphone for this site in your browser settings and reload, or type your trades instead.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No microphone found. Connect one, or type your trades instead.";
    case "NotReadableError":
    case "TrackStartError":
      return "Your microphone is busy — another app or tab may be using it. Close it and try again.";
    case "SecurityError":
      return "Voice entry needs a secure (https) connection. Type your trades instead.";
    default:
      return "Couldn't start recording. Try again, or type your trades instead.";
  }
}

type Phase = "idle" | "recording" | "transcribing";

export function VoiceRecorder({
  onTranscript,
  disabled,
}: {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Survives a failed upload so "Try again" reuses the recording instead of
  // making the user dictate it all over again.
  const blobRef = useRef<Blob | null>(null);

  /**
   * Stopping the recorder does NOT release the microphone — the browser
   * keeps showing its recording indicator (the orange dot on iOS, a red dot
   * on the Chrome tab), which reads as "this app is still listening". Every
   * exit path has to come through here.
   */
  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const upload = useCallback(
    async (blob: Blob) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const extension = blob.type.split(";")[0].split("/")[1] || "webm";
      const form = new FormData();
      // The filename is cosmetic — the server reads the blob's media type.
      form.append("audio", blob, `recording.${extension}`);

      setPhase("transcribing");
      setError(null);

      try {
        const response = await fetch("/api/ai/transcribe", {
          method: "POST",
          body: form,
          // No Content-Type header: the browser must set the multipart
          // boundary itself.
          signal: controller.signal,
        });
        const body = (await response.json().catch(() => ({}))) as {
          text?: string;
          error?: string;
        };

        if (!response.ok) {
          setError(
            response.status === 401
              ? "Your session expired. Reload the page and sign in again."
              : (body.error ??
                  "Transcription failed. Try again, or type your trades instead.")
          );
          // Retrying a rejected recording only helps when the recording
          // itself wasn't the problem.
          setCanRetry(response.status >= 500 || response.status === 429);
          setPhase("idle");
          return;
        }

        blobRef.current = null;
        setCanRetry(false);
        setPhase("idle");
        onTranscript(body.text ?? "");
      } catch (uploadError) {
        if ((uploadError as Error)?.name === "AbortError") return;
        setError(
          "Couldn't reach the server. Your recording is still here — try again."
        );
        setCanRetry(true);
        setPhase("idle");
      }
    },
    [onTranscript]
  );

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    stopTimer();
    if (!recorder || recorder.state === "inactive") {
      releaseStream();
      setPhase("idle");
      return;
    }
    recorder.stop(); // a final dataavailable fires before onstop
  }, [releaseStream, stopTimer]);

  const start = useCallback(async () => {
    setError(null);
    setCanRetry(false);

    if (
      typeof window === "undefined" ||
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError(
        "Voice entry needs a secure (https) connection. Type your trades instead."
      );
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError(
        "This browser can't record audio. Try Chrome or Safari, or type your trades instead."
      );
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (micError) {
      setError(describeMicError(micError));
      releaseStream();
      return;
    }
    streamRef.current = stream;

    const mimeType = pickMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        // Opus at 48 kbps is clean speech; three minutes is about 1 MB.
        audioBitsPerSecond: 48_000,
      });
    } catch {
      releaseStream();
      setError(
        "This browser can't record audio. Try Chrome or Safari, or type your trades instead."
      );
      return;
    }

    recorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };

    recorder.onerror = () => {
      stopTimer();
      releaseStream();
      chunksRef.current = [];
      setPhase("idle");
      setError("Recording stopped unexpectedly. Try again.");
    };

    recorder.onstop = () => {
      releaseStream();
      // The negotiated type, not the requested one — they can differ.
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
      chunksRef.current = [];

      if (blob.size < MIN_AUDIO_BYTES) {
        setPhase("idle");
        setError("That was too short — tap record, wait a beat, then speak.");
        return;
      }
      if (blob.size > MAX_AUDIO_BYTES) {
        setPhase("idle");
        setError("That recording is too long — keep it under 3 minutes.");
        return;
      }

      blobRef.current = blob;
      void upload(blob);
    };

    startedAtRef.current = Date.now();
    setElapsedMs(0);
    // Periodic chunks rather than one huge buffer at the end.
    recorder.start(1000);
    setPhase("recording");

    // Derive elapsed time from the clock rather than counting ticks: a
    // counter drifts and stalls when the tab is backgrounded, which would
    // silently disable the auto-stop below.
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= MAX_RECORDING_SECONDS * 1000) {
        toast.info(
          "Stopped at the 3-minute limit — transcribing what you recorded."
        );
        stop();
      }
    }, 250);
  }, [releaseStream, stop, stopTimer, upload]);

  // iOS suspends MediaRecorder when a PWA is backgrounded, which yields a
  // truncated file. Stop cleanly instead and keep what we have.
  useEffect(() => {
    if (phase !== "recording") return;
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") stop();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [phase, stop]);

  // Navigating away mid-recording must still release the microphone.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (timerRef.current) clearInterval(timerRef.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        try {
          recorder.stop();
        } catch {
          // Already torn down by the browser — the stream still needs stopping.
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const atLimit = elapsedMs >= (MAX_RECORDING_SECONDS - 15) * 1000;

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      {phase === "recording" ? (
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="size-2.5 shrink-0 animate-pulse rounded-full bg-destructive"
          />
          <span
            className={cn(
              "font-mono text-sm tabular-nums",
              atLimit && "text-destructive"
            )}
            aria-live="off"
          >
            {formatElapsed(elapsedMs)}
          </span>
          <span className="flex-1 text-sm text-muted-foreground">
            Listening…
          </span>
          <Button type="button" size="lg" className="h-11" onClick={stop}>
            <Square className="size-4 fill-current" />
            Stop
          </Button>
        </div>
      ) : phase === "transcribing" ? (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 shrink-0 animate-spin" />
          Transcribing your recording…
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Button
            type="button"
            size="lg"
            className="h-11 flex-1"
            onClick={start}
            disabled={disabled}
          >
            <Mic className="size-4" />
            Start recording
          </Button>
          {canRetry ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11"
              onClick={() => {
                const blob = blobRef.current;
                if (blob) void upload(blob);
              }}
            >
              <RotateCcw className="size-4" />
              Try again
            </Button>
          ) : null}
        </div>
      )}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Speak naturally — say the date, instrument, direction and result for
          each trade. Up to 3 minutes; nothing is saved until you review and
          confirm.
        </p>
      )}
    </div>
  );
}
