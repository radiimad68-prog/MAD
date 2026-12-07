import { useCallback, useEffect, useRef, useState } from "react";
import type { SupportedLanguage } from "../data/imadProfile";

export type VoiceSessionState =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "error";

export interface TranscriptEntry {
  id: string;
  speaker: "visitor" | "mad";
  text: string;
  timestamp: string;
}

function downsampleTo16k(
  buffer: Float32Array,
  inputSampleRate: number
): Float32Array {
  if (inputSampleRate === 16000) return buffer;
  const ratio = inputSampleRate / 16000;
  const outputLength = Math.floor(buffer.length / ratio);
  const result = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const pos = i * ratio;
    const index = Math.floor(pos);
    const frac = pos - index;
    const nextIndex = Math.min(index + 1, buffer.length - 1);
    result[i] = buffer[index] * (1 - frac) + buffer[nextIndex] * frac;
  }
  return result;
}

function float32ToBase64Pcm16(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function formatNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function useLiveVoice(language: SupportedLanguage) {
  const [status, setStatus] = useState<VoiceSessionState>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState({ input: 0, output: 0 });

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef(false);
  const statusRef = useRef<VoiceSessionState>("idle");
  const rafRef = useRef<number | null>(null);
  const pendingPromptRef = useRef<string | null>(null);
  const languageRef = useRef<SupportedLanguage>(language);

  useEffect(() => {
    languageRef.current = language;
    if (
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN &&
      (statusRef.current === "listening" || statusRef.current === "speaking")
    ) {
      wsRef.current.send(JSON.stringify({ type: "language", language }));
    }
  }, [language]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const setStatusSafe = useCallback((next: VoiceSessionState) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const appendTranscript = useCallback(
    (speaker: "visitor" | "mad", chunk: string) => {
      const cleaned = chunk;
      if (!cleaned) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.speaker === speaker) {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...last,
            text: last.text + cleaned,
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            speaker,
            text: cleaned,
            timestamp: formatNow(),
          },
        ];
      });
    },
    []
  );

  const clearAudioQueue = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const stopSession = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    clearAudioQueue();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }

    inputAnalyserRef.current = null;
    outputAnalyserRef.current = null;

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    pendingPromptRef.current = null;
    setAudioLevels({ input: 0, output: 0 });
    setIsMuted(false);
    isMutedRef.current = false;
    setStatusSafe("idle");
  }, [clearAudioQueue, setStatusSafe]);

  const playAudioChunk = useCallback((base64Data: string) => {
    const outCtx = outputCtxRef.current;
    const outAnalyser = outputAnalyserRef.current;
    if (!outCtx || !outAnalyser) return;

    if (outCtx.state === "suspended") {
      outCtx.resume().catch(() => undefined);
    }

    const float32 = base64Pcm16ToFloat32(base64Data);
    const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(float32), 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outAnalyser);

    const now = outCtx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setStatusSafe("speaking");

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (
        activeSourcesRef.current.size === 0 &&
        statusRef.current === "speaking"
      ) {
        setStatusSafe("listening");
      }
    };
  }, [setStatusSafe]);

  const startMeterLoop = useCallback(() => {
    const inputData = new Uint8Array(256);
    const outputData = new Uint8Array(256);

    const measure = (analyser: AnalyserNode | null, buf: Uint8Array): number => {
      if (!analyser) return 0;
      analyser.getByteTimeDomainData(buf as Uint8Array<ArrayBuffer>);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const normalized = (buf[i] - 128) / 128;
        sum += normalized * normalized;
      }
      return Math.min(1, Math.sqrt(sum / buf.length) * 3.5);
    };

    const tick = () => {
      const inLevel = isMutedRef.current
        ? 0
        : measure(inputAnalyserRef.current, inputData);
      const outLevel = measure(outputAnalyserRef.current, outputData);
      setAudioLevels({ input: inLevel, output: outLevel });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startSession = useCallback(
    async (initialPrompt?: string) => {
      if (statusRef.current !== "idle" && statusRef.current !== "error") {
        if (initialPrompt && wsRef.current?.readyState === WebSocket.OPEN) {
          appendTranscript("visitor", initialPrompt);
          wsRef.current.send(
            JSON.stringify({ type: "text", text: initialPrompt })
          );
        }
        return;
      }

      setErrorMessage(null);
      setElapsedSeconds(0);
      setStatusSafe("connecting");
      pendingPromptRef.current = initialPrompt ?? null;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;

        const inputAnalyser = inputCtx.createAnalyser();
        inputAnalyser.fftSize = 256;
        inputAnalyserRef.current = inputAnalyser;

        const outputAnalyser = outputCtx.createAnalyser();
        outputAnalyser.fftSize = 256;
        outputAnalyser.connect(outputCtx.destination);
        outputAnalyserRef.current = outputAnalyser;

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        const silentMonitor = inputCtx.createGain();
        silentMonitor.gain.value = 0;

        source.connect(inputAnalyser);
        inputAnalyser.connect(processor);
        processor.connect(silentMonitor);
        silentMonitor.connect(inputCtx.destination);
        processorRef.current = processor;

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/live?lang=${encodeURIComponent(
          languageRef.current
        )}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        processor.onaudioprocess = (event) => {
          if (
            isMutedRef.current ||
            !wsRef.current ||
            wsRef.current.readyState !== WebSocket.OPEN ||
            statusRef.current === "connecting"
          ) {
            return;
          }
          const raw = event.inputBuffer.getChannelData(0);
          const pcm16k = downsampleTo16k(raw, inputCtx.sampleRate);
          const base64 = float32ToBase64Pcm16(pcm16k);
          wsRef.current.send(JSON.stringify({ type: "audio", data: base64 }));
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === "ready") {
              setStatusSafe("listening");
              startMeterLoop();
              if (pendingPromptRef.current) {
                const prompt = pendingPromptRef.current;
                pendingPromptRef.current = null;
                appendTranscript("visitor", prompt);
                ws.send(JSON.stringify({ type: "text", text: prompt }));
              }
            } else if (msg.type === "audio" && msg.data) {
              playAudioChunk(msg.data);
            } else if (msg.type === "inputTranscript" && msg.text) {
              appendTranscript("visitor", msg.text);
            } else if (msg.type === "outputTranscript" && msg.text) {
              appendTranscript("mad", msg.text);
            } else if (msg.type === "interrupted") {
              clearAudioQueue();
              if (statusRef.current === "speaking") {
                setStatusSafe("listening");
              }
            } else if (msg.type === "error") {
              setErrorMessage(
                msg.message || "Unable to connect to MAD voice service."
              );
              stopSession();
              setStatusSafe("error");
            }
          } catch {
            // Ignore malformed message
          }
        };

        ws.onerror = () => {
          setErrorMessage(
            "WebSocket connection failed. Please verify the server is running."
          );
          stopSession();
          setStatusSafe("error");
        };

        ws.onclose = () => {
          if (
            statusRef.current === "listening" ||
            statusRef.current === "speaking" ||
            statusRef.current === "connecting"
          ) {
            stopSession();
          }
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.name === "NotAllowedError"
              ? "Microphone access was denied. Enable microphone permissions or ask MAD via text."
              : err.message
            : "Could not initialize audio hardware.";
        setErrorMessage(message);
        stopSession();
        setStatusSafe("error");
      }
    },
    [
      appendTranscript,
      clearAudioQueue,
      playAudioChunk,
      setStatusSafe,
      startMeterLoop,
      stopSession,
    ]
  );

  const sendTextMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        appendTranscript("visitor", trimmed);
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
      } else {
        await startSession(trimmed);
      }
    },
    [appendTranscript, startSession]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  useEffect(() => {
    if (status !== "listening" && status !== "speaking") return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  return {
    status,
    isMuted,
    errorMessage,
    transcript,
    elapsedSeconds,
    audioLevels,
    startSession,
    stopSession,
    toggleMute,
    sendTextMessage,
    clearTranscript,
  };
}
