import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Download,
  Loader2,
  Mail,
  MapPin,
  Mic,
  MicOff,
  Phone,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import {
  IMAD_PROFILE,
  LANGUAGE_OPTIONS,
  SUGGESTED_PROMPTS,
  type SupportedLanguage,
} from "./data/imadProfile";
import { useLiveVoice } from "./hooks/useLiveVoice";
import { VoiceVisualizer } from "./components/VoiceVisualizer";

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export default function App() {
  const [selectedLanguage, setSelectedLanguage] =
    useState<SupportedLanguage>("auto");
  const [textInput, setTextInput] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const {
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
  } = useLiveVoice(selectedLanguage);

  const isLive = status === "listening" || status === "speaking";
  const isConnecting = status === "connecting";

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  const activeLangMeta =
    LANGUAGE_OPTIONS.find((item) => item.code === selectedLanguage) ??
    LANGUAGE_OPTIONS[0];

  const statusMeta = (() => {
    switch (status) {
      case "connecting":
        return {
          label: "Connecting",
          icon: <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D8B467]" />,
        };
      case "listening":
        return isMuted
          ? {
              label: "Microphone Muted",
              icon: <MicOff className="h-3.5 w-3.5 text-[#A1A1AA]" />,
            }
          : {
              label: "Listening",
              icon: <Mic className="h-3.5 w-3.5 text-[#D8B467]" />,
            };
      case "speaking":
        return {
          label: "MAD Speaking",
          icon: <Volume2 className="h-3.5 w-3.5 text-[#D8B467]" />,
        };
      case "error":
        return {
          label: "Attention Required",
          icon: <MicOff className="h-3.5 w-3.5 text-rose-400" />,
        };
      default:
        return {
          label: "Standby",
          icon: <Mic className="h-3.5 w-3.5 text-[#71717A]" />,
        };
    }
  })();

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const message = textInput;
    setTextInput("");
    await sendTextMessage(message);
  };

  return (
    <div className="min-h-screen bg-[#070708] text-[#F4F4F5] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#1A1A1E] bg-[#070708]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#assistant"
            className="text-2xl font-medium tracking-[0.14em] text-[#F4F4F5] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            MAD
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 text-sm text-[#A1A1AA]"
          >
            <a
              href="#assistant"
              className="hover:text-[#F4F4F5] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Assistant
            </a>
            <a
              href="#profile"
              className="hover:text-[#F4F4F5] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Profile
            </a>
            <a
              href="#experience"
              className="hover:text-[#F4F4F5] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Experience
            </a>
            <a
              href="#contact"
              className="hover:text-[#F4F4F5] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <a
            href={IMAD_PROFILE.cvUrl}
            download="Imad_Eddine_RADI_CV.pdf"
            className="inline-flex items-center gap-2 border border-[#27272D] bg-[#101012] px-4 py-2 text-xs font-medium text-[#F4F4F5] rounded-lg hover:border-[#D8B467]/60 hover:text-[#D8B467] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download CV</span>
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero & Live Voice Console */}
        <section
          id="assistant"
          className="mx-auto max-w-6xl px-6 pt-12 pb-16 lg:pt-16 lg:pb-20"
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-stretch">
            {/* Left Column: Editorial Introduction & Controls */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <p className="text-xs tracking-wide text-[#A1A1AA]">
                  <span>Imad Eddine RADI</span>
                  <span className="mx-2 text-[#3F3F46]" aria-hidden="true">
                    ·
                  </span>
                  <span>Executive Voice Assistant</span>
                  <span className="mx-2 text-[#3F3F46]" aria-hidden="true">
                    ·
                  </span>
                  <span>Paris</span>
                </p>

                <h1
                  className="text-5xl sm:text-6xl font-normal tracking-tight text-[#F4F4F5] leading-[1.04]"
                  style={{
                    fontFamily: "var(--font-display)",
                    textWrap: "balance",
                  }}
                >
                  Meet MAD, the voice of{" "}
                  <span className="italic text-[#D8B467]">Imad’s</span>{" "}
                  professional dossier.
                </h1>

                <p className="max-w-xl text-[15px] leading-relaxed text-[#A1A1AA]">
                  Speak naturally in English, French, Arabic, or Spanish. MAD
                  delivers real-time spoken briefings on Imad’s commercial
                  experience, digital marketing education, and availability for
                  a 4-month internship.
                </p>

                {/* Language Selector Segmented Control */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between text-xs text-[#71717A]">
                    <span>Spoken language preference</span>
                    <span className="text-[#A1A1AA]">
                      {activeLangMeta.greetingHint}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Language preference"
                    className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1F1F23] bg-[#101012] p-1"
                  >
                    {LANGUAGE_OPTIONS.map((option) => {
                      const active = selectedLanguage === option.code;
                      return (
                        <button
                          key={option.code}
                          type="button"
                          onClick={() => setSelectedLanguage(option.code)}
                          className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467] ${
                            active
                              ? "bg-[#D8B467] text-[#070708]"
                              : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                          }`}
                        >
                          {option.nativeLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Primary Voice Controls & Suggested Prompts */}
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  {!isLive && !isConnecting ? (
                    <button
                      type="button"
                      onClick={() => startSession()}
                      className="inline-flex items-center gap-2.5 rounded-lg bg-[#D8B467] px-6 py-3 text-sm font-semibold text-[#070708] hover:bg-[#E4C37C] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070708]"
                    >
                      <Mic className="h-4 w-4" aria-hidden="true" />
                      <span>Start Voice Conversation</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={stopSession}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#2C2C34] bg-[#141417] px-5 py-3 text-sm font-medium text-[#F4F4F5] hover:border-rose-400/50 hover:text-rose-200 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467]"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>End Session</span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleMute}
                        disabled={isConnecting}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#2C2C34] bg-[#101012] px-4 py-3 text-sm font-medium text-[#A1A1AA] hover:text-[#F4F4F5] disabled:opacity-50 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467]"
                      >
                        {isMuted ? (
                          <>
                            <MicOff className="h-4 w-4 text-[#D8B467]" aria-hidden="true" />
                            <span>Unmute</span>
                          </>
                        ) : (
                          <>
                            <Mic className="h-4 w-4" aria-hidden="true" />
                            <span>Mute Mic</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>

                {/* Quick Multilingual Prompts */}
                <div className="space-y-2 border-t border-[#1A1A1E] pt-5">
                  <p className="text-xs text-[#71717A]">
                    Ask directly in any language
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {SUGGESTED_PROMPTS.map((item) => (
                      <button
                        key={item.lang}
                        type="button"
                        onClick={() => {
                          setSelectedLanguage(item.lang);
                          sendTextMessage(item.text);
                        }}
                        className="group flex items-start justify-between gap-2 rounded-lg border border-[#1A1A1E] bg-[#0B0B0D] px-3.5 py-2.5 text-left text-xs text-[#A1A1AA] hover:border-[#2C2C34] hover:text-[#F4F4F5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B467]"
                      >
                        <span
                          dir={item.lang === "ar" ? "rtl" : "ltr"}
                          className="line-clamp-2 leading-relaxed"
                        >
                          {item.text}
                        </span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-[#52525B] group-hover:text-[#D8B467] transition-colors mt-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Minimalist Voice Console */}
            <div className="lg:col-span-6 flex">
              <div className="flex w-full flex-col justify-between rounded-2xl border border-[#1F1F23] bg-[#101012] p-6 sm:p-8">
                {/* Console Header */}
                <div className="flex items-center justify-between border-b border-[#1C1C21] pb-4">
                  <div className="flex items-center gap-2.5 text-xs font-medium text-[#E4E4E7]">
                    {statusMeta.icon}
                    <span>{statusMeta.label}</span>
                    <span className="text-[#3F3F46]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#A1A1AA]">
                      {activeLangMeta.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#71717A]">
                    {transcript.length > 0 && (
                      <button
                        type="button"
                        onClick={clearTranscript}
                        className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
                      >
                        Clear log
                      </button>
                    )}
                    <span
                      className="tabular-nums text-[#A1A1AA]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {formatDuration(elapsedSeconds)}
                    </span>
                  </div>
                </div>

                {/* Acoustic Visualizer Stage */}
                <div className="flex flex-col items-center justify-center py-8">
                  <VoiceVisualizer
                    status={status}
                    inputLevel={audioLevels.input}
                    outputLevel={audioLevels.output}
                    isMuted={isMuted}
                  />
                  <p className="mt-4 text-xs text-[#71717A] text-center max-w-xs">
                    {status === "idle" &&
                      "Press Start Voice Conversation or send a question below to speak with MAD."}
                    {status === "connecting" &&
                      "Establishing real-time audio channel with MAD..."}
                    {status === "listening" &&
                      (isMuted
                        ? "Microphone is muted. Unmute to speak or type below."
                        : "MAD is listening. Speak naturally in English, French, Arabic, or Spanish.")}
                    {status === "speaking" &&
                      "MAD is responding. Speak at any time to interrupt."}
                    {status === "error" &&
                      "Voice connection paused. Check your audio permissions or retry."}
                  </p>
                </div>

                {/* Error Banner */}
                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-xs text-rose-200"
                  >
                    {errorMessage}
                  </div>
                )}

                {/* Live Transcript Stream */}
                <div className="flex flex-col gap-3 border-t border-[#1C1C21] pt-4">
                  <div className="h-44 overflow-y-auto pr-1 space-y-3">
                    {transcript.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-center">
                        <p className="text-xs text-[#52525B]">
                          Live conversation transcript will appear here.
                        </p>
                      </div>
                    ) : (
                      transcript.map((entry) => (
                        <div
                          key={entry.id}
                          className="space-y-1 text-sm leading-relaxed"
                        >
                          <div className="flex items-center gap-2 text-[11px] text-[#71717A]">
                            <span
                              className={
                                entry.speaker === "mad"
                                  ? "font-medium text-[#D8B467]"
                                  : "font-medium text-[#E4E4E7]"
                              }
                            >
                              {entry.speaker === "mad" ? "MAD" : "You"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className="tabular-nums"
                              style={{ fontFamily: "var(--font-mono)" }}
                            >
                              {entry.timestamp}
                            </span>
                          </div>
                          <p
                            dir="auto"
                            className="text-[13.5px] text-[#D4D4D8] leading-relaxed"
                          >
                            {entry.text}
                          </p>
                        </div>
                      ))
                    )}
                    <div ref={transcriptEndRef} />
                  </div>

                  {/* Text Message Fallback Input */}
                  <form
                    onSubmit={handleTextSubmit}
                    className="flex items-center gap-2 border-t border-[#1C1C21] pt-3"
                  >
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Or ask MAD by typing in EN, FR, AR, or ES..."
                      aria-label="Ask MAD by text"
                      className="w-full rounded-lg border border-[#1F1F23] bg-[#070708] px-3.5 py-2.5 text-xs text-[#F4F4F5] placeholder-[#52525B] focus:border-[#D8B467]/60 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!textInput.trim()}
                      aria-label="Send message to MAD"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#27272D] bg-[#141417] text-[#E4E4E7] hover:border-[#D8B467]/60 hover:text-[#D8B467] disabled:opacity-40 transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>

          {/* Key Metadata Strip Below Hero Split */}
          <div
            id="profile"
            className="mt-14 grid grid-cols-1 gap-6 border-y border-[#1A1A1E] py-7 sm:grid-cols-2 lg:grid-cols-4"
          >
            {IMAD_PROFILE.metrics.map((metric) => (
              <div key={metric.label} className="space-y-1.5">
                <p className="text-xs text-[#71717A]">{metric.label}</p>
                <p className="text-sm font-medium text-[#F4F4F5] tabular-nums">
                  {metric.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Executive Summary */}
        <section className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                className="text-2xl font-normal text-[#F4F4F5]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                01. Executive Profile
              </h2>
            </div>
            <div className="lg:col-span-8">
              <p className="text-base leading-relaxed text-[#D4D4D8] max-w-2xl">
                {IMAD_PROFILE.summary}
              </p>
            </div>
          </div>
        </section>

        {/* Experience Timeline */}
        <section
          id="experience"
          className="mx-auto max-w-6xl border-t border-[#1A1A1E] px-6 py-14"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                className="text-2xl font-normal text-[#F4F4F5]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                02. Professional Experience
              </h2>
            </div>
            <div className="lg:col-span-8 divide-y divide-[#1A1A1E]">
              {IMAD_PROFILE.experiences.map((exp, idx) => (
                <article
                  key={`${exp.company}-${exp.period}`}
                  className={idx === 0 ? "pb-8" : "py-8"}
                >
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                    <div>
                      <h3 className="text-lg font-medium text-[#F4F4F5]">
                        {exp.role}
                      </h3>
                      <p className="text-sm text-[#D8B467]">{exp.company}</p>
                    </div>
                    <p
                      className="text-xs text-[#71717A] tabular-nums"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      <span>{exp.period}</span>
                      <span className="mx-2 text-[#3F3F46]" aria-hidden="true">
                        ·
                      </span>
                      <span>{exp.duration}</span>
                      <span className="mx-2 text-[#3F3F46]" aria-hidden="true">
                        ·
                      </span>
                      <span>{exp.location}</span>
                    </p>
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-[#A1A1AA]">
                    {exp.missions.map((mission) => (
                      <li key={mission} className="flex items-start gap-3">
                        <span
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#52525B]"
                          aria-hidden="true"
                        />
                        <span>{mission}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Education */}
        <section className="mx-auto max-w-6xl border-t border-[#1A1A1E] px-6 py-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                className="text-2xl font-normal text-[#F4F4F5]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                03. Education
              </h2>
            </div>
            <div className="lg:col-span-8 divide-y divide-[#1A1A1E]">
              {IMAD_PROFILE.education.map((edu, idx) => (
                <div
                  key={edu.degree}
                  className={`flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline ${
                    idx === 0 ? "pb-6" : "py-6"
                  }`}
                >
                  <div className="space-y-1">
                    <h3 className="text-base font-medium text-[#F4F4F5]">
                      {edu.degree}
                    </h3>
                    <p className="text-sm text-[#A1A1AA]">
                      {edu.institution}
                    </p>
                  </div>
                  <p
                    className="text-xs text-[#71717A] tabular-nums shrink-0"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    <span>{edu.period}</span>
                    <span className="mx-2 text-[#3F3F46]" aria-hidden="true">
                      ·
                    </span>
                    <span>{edu.detail}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Capabilities, Tools & Languages */}
        <section className="mx-auto max-w-6xl border-t border-[#1A1A1E] px-6 py-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                className="text-2xl font-normal text-[#F4F4F5]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                04. Capabilities & Tools
              </h2>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 gap-10 sm:grid-cols-3">
              <div className="space-y-3">
                <h3 className="text-xs font-medium text-[#71717A]">
                  CRM & Software
                </h3>
                <ul className="space-y-3 text-sm">
                  {IMAD_PROFILE.tools.map((tool) => (
                    <li key={tool.name} className="space-y-0.5">
                      <p className="text-[#F4F4F5] font-medium">{tool.name}</p>
                      <p className="text-xs text-[#71717A]">{tool.note}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-medium text-[#71717A]">
                  Core Strengths
                </h3>
                <ul className="space-y-2.5 text-sm text-[#D4D4D8]">
                  {IMAD_PROFILE.strengths.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-medium text-[#71717A]">
                    CV Languages
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {IMAD_PROFILE.cvLanguages.map((lang) => (
                      <li
                        key={lang.name}
                        className="flex items-center justify-between text-[#D4D4D8]"
                      >
                        <span>{lang.name}</span>
                        <span className="text-xs text-[#71717A]">
                          {lang.level}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 border-t border-[#1A1A1E] pt-5">
                  <h3 className="text-xs font-medium text-[#71717A]">
                    Interests
                  </h3>
                  <p className="text-sm text-[#A1A1AA]">
                    {IMAD_PROFILE.interests.join(" · ")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Contact Footer */}
      <footer
        id="contact"
        className="border-t border-[#1A1A1E] bg-[#070708]"
      >
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p
              className="text-xl text-[#F4F4F5]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {IMAD_PROFILE.name}
            </p>
            <p className="text-xs text-[#71717A]">
              Available for a 4-month commercial or management internship
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
            <a
              href={`mailto:${IMAD_PROFILE.email}`}
              className="inline-flex items-center gap-2 hover:text-[#D8B467] transition-colors"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{IMAD_PROFILE.email}</span>
            </a>
            <a
              href="tel:+33626303843"
              className="inline-flex items-center gap-2 hover:text-[#D8B467] transition-colors tabular-nums"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{IMAD_PROFILE.phone}</span>
            </a>
            <span className="inline-flex items-center gap-2 text-[#71717A]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{IMAD_PROFILE.location}</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
