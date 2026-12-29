"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionResultItem = {
  isFinal: boolean;
  0?: { transcript?: string };
};

type SpeechRecognitionResultEvent = {
  resultIndex: number;
  results: SpeechRecognitionResultItem[] & { length: number };
};

type SpeechRecognitionErrorLike = { error: string };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window &
    typeof globalThis & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useBrowserSpeechInput({
  onFinalTranscript,
  onInterimTranscript,
  lang = "en-US",
}: {
  onFinalTranscript: (text: string) => void;
  onInterimTranscript?: (text: string) => void;
  lang?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListenRef = useRef(false);

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
  }, []);

  const stop = useCallback(() => {
    wantListenRef.current = false;
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError("Voice input is not supported in this browser. Use Chrome or Edge.");
      return;
    }
    setError(null);
    wantListenRef.current = true;

    const rec = new Ctor();
    recognitionRef.current = rec;
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const part = event.results[i]?.[0]?.transcript ?? "";
        if (event.results[i]?.isFinal) finalText += part;
        else interim += part;
      }
      if (interim.trim() && onInterimTranscript) {
        onInterimTranscript(interim.trim());
      }
      if (finalText.trim()) {
        onFinalTranscript(finalText.trim());
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === "aborted" || ev.error === "no-speech") {
        setListening(false);
        return;
      }
      setError(
        ev.error === "not-allowed"
          ? "Microphone access was blocked. Allow the mic in browser settings."
          : "Could not hear you. Try again or type your answer.",
      );
      setListening(false);
      wantListenRef.current = false;
    };

    rec.onend = () => {
      setListening(false);
      if (wantListenRef.current) {
        wantListenRef.current = false;
      }
    };

    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Microphone is busy. Try again in a moment.");
      setListening(false);
    }
  }, [lang, onFinalTranscript, onInterimTranscript]);

  const toggle = useCallback(() => {
    if (listening) stop();
    else start();
  }, [listening, start, stop]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { supported, listening, error, start, stop, toggle, clearError: () => setError(null) };
}