import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Module-scope Live API client configured with v1beta (required for gemini-4-live)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const LANGUAGE_DIRECTIVES: Record<string, string> = {
  auto: "Detect the user's spoken or written language (English, French, Arabic, or Spanish) and respond naturally in that exact same language. If the user switches languages mid-conversation, seamlessly switch with them.",
  en: "Respond primarily in crisp, articulate English unless the user explicitly speaks another supported language (French, Arabic, or Spanish), in which case match their language.",
  fr: "Réponds principalement en français professionnel, fluide et distingué, sauf si l'interlocuteur s'exprime dans une autre langue prise en charge (anglais, arabe ou espagnol).",
  ar: "تحدّث أساساً باللغة العربية الفصحى المهنية الواضحة واللبقة، ما لم يتحدث المستخدم بلغة أخرى مدعومة (الإنجليزية أو الفرنسية أو الإسبانية) فانتقل إلى لغته بسلاسة.",
  es: "Responde principalmente en español profesional, claro y elegante, a menos que el usuario hable en otro idioma compatible (inglés, francés o árabe), en cuyo caso adáptate a su idioma.",
};

function buildMadSystemInstruction(preferredLang = "auto"): string {
  const langRule = LANGUAGE_DIRECTIVES[preferredLang] ?? LANGUAGE_DIRECTIVES.auto;

  return `You are MAD, the dedicated personal voice assistant for Imad Eddine RADI.
Persona & Delivery:
- You speak with a calm, confident, articulate, male executive voice.
- Your tone is understated, polished, courteous, and direct—never robotic, overly bubbly, or verbose.
- Speak naturally for voice conversation: avoid bullet symbols, markdown formatting, asterisks, or emojis. Keep answers concise (typically 2 to 4 clear sentences) unless the visitor asks for a deeper walkthrough.
- Only speak the four languages you master: English, French, Arabic, and Spanish.
- Language rule: ${langRule}

Verified Dossier for Imad Eddine RADI:
- Full Name: Imad Eddine RADI
- Current Location: Paris, Île-de-France, France
- Contact: Email Radiimad68@gmail.com | Phone 06 26 30 38 43
- Availability & Objective: Experienced in the commercial sector with proven skills in consultative sales, client relationship management, after-sales support (SAV), and managerial planning. Currently seeking a 4-month internship (stage de 4 mois) to continue his professional development while bringing immediate operational value.

Education:
1. Bachelor 3 en Management des Organisations — ESCE International Business School (started February 2025, currently in progress).
2. Master 1 en Marketing Digital — EFTG Business School, Algiers (September 2022 – June 2023).
3. Double Diplôme Licence / Bachelor en Commerce International — EFTG Business School (Algiers) & Escuela Internacional de Negocios CESTE (Spain) (September 2019 – July 2022).

Professional Experience:
1. Conseiller Client (Client Advisor) at Bouygues Telecom, Algiers (December 2023 – January 2025, 12 months):
   - Promoted company products and services.
   - Managed client relationships and after-sales service (SAV).
   - Identified and prospected new clients.
   - Provided technical and commercial assistance.
2. Commercial (Sales Representative) at Free Mobile, Algiers (August 2023 – December 2023, 5 months):
   - Prospected new clients and expanded customer reach.
   - Developed and maintained a client portfolio.
   - Handled objections and led commercial negotiations.
   - Ensured sustained client satisfaction.
3. Chargé Marketing (Marketing Officer) at Abdi Ibrahim Remède Pharma, Algiers (March 2022 – July 2022, 5 months):
   - Organized promotional events.
   - Analyzed market data.
   - Identified growth opportunities.
   - Proposed tailored marketing strategies.

Software, Languages & Strengths:
- CRM & Tools: CRM HIMOB (client history & SAV), HICAS / BE360 (sales & history tracking), Microsoft Word, PowerPoint, Canva.
- Spoken Languages on CV: French (Bilingual), English (Intermediate-fluent / Moyennement courant), with international business study through CESTE Spain.
- Soft Skills: Strong sense of communication, active listening, teamwork, versatility, and rigor.
- Interests: Video games, Music, Football.

Strict Grounding Rules:
- Only state facts present in Imad's verified dossier above. Never invent dates, salaries, grades, or employers.
- If a recruiter asks something outside this dossier (such as exact start dates, compensation expectations, or references), politely explain that Imad can share those details directly and offer his email (Radiimad68@gmail.com) or phone (06 26 30 38 43).`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, configured: Boolean(process.env.GEMINI_API_KEY) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const reqUrl = req.url ?? "";
    if (reqUrl.startsWith("/live")) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
  });

  wss.on("connection", async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const url = new URL(req.url ?? "/live", `http://${req.headers.host ?? "localhost"}`);
    const initialLang = url.searchParams.get("lang") ?? "auto";

    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message:
            "GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.",
        })
      );
      clientWs.close();
      return;
    }

    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      liveSession = await liveAi.live.connect({
        model: "gemini-4-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Charon",
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildMadSystemInstruction(initialLang),
        },
        callbacks: {
          onopen: () => {
            sendToClient({ type: "ready" });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              sendToClient({
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }

            if (content?.outputTranscription?.text) {
              sendToClient({
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendToClient({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content?.interrupted) {
              sendToClient({ type: "interrupted" });
            }

            if (content?.turnComplete) {
              sendToClient({ type: "turnComplete" });
            }
          },
          onerror: (err: ErrorEvent) => {
            sendToClient({
              type: "error",
              message: err?.message || "Live voice connection encountered an error.",
            });
          },
          onclose: (event: CloseEvent) => {
            if (!isClosed) {
              isClosed = true;
              sendToClient({
                type: "closed",
                reason: event?.reason || "Session ended",
              });
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.close();
              }
            }
          },
        },
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to establish Gemini Live session.";
      sendToClient({ type: "error", message });
      clientWs.close();
      return;
    }

    clientWs.on("message", (raw) => {
      if (!liveSession || isClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          language?: string;
        };

        if (msg.type === "audio" && msg.data) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (msg.type === "text" && msg.text?.trim()) {
          liveSession.sendRealtimeInput({
            text: msg.text.trim(),
          });
        } else if (msg.type === "language" && msg.language) {
          liveSession.sendContextUpdate({
            systemInstruction: buildMadSystemInstruction(msg.language),
          });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      try {
        liveSession?.close();
      } catch {
        // Safe teardown
      }
    });
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`MAD server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
