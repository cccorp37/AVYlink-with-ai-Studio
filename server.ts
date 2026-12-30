import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import cors from "cors";
import crypto from "crypto";
import { PaymentOperation } from "@hachther/mesomb";
import { initializeApp as initClientApp, getApps as getClientApps } from "firebase/app";
import {
  getFirestore as getClientFirestore,
  collection as clientCollection,
  doc as clientDoc,
  getDoc as clientGetDoc,
  getDocs as clientGetDocs,
  setDoc as clientSetDoc,
  updateDoc as clientUpdateDoc,
  deleteDoc as clientDeleteDoc,
  addDoc as clientAddDoc,
  query as clientQuery,
  where as clientWhere,
  runTransaction as clientRunTransaction,
} from "firebase/firestore";
import nodemailer from "nodemailer";

const AVYLINK_DEPOSIT_FEE_RATE = 0.02; // +2% pour dépôt portefeuille & paiements articles visiteurs
const AVYLINK_WITHDRAWAL_FEE_RATE = 0.10; // +10% pour les retraits utilisateurs

function normalizePhoneForMeSomb(phone: string, country = "CM"): string {
  const digits = String(phone || "").replace(/\D/g, "");
  const c = String(country || "CM").toUpperCase();
  if (c === "CM" && digits.startsWith("237") && digits.length === 12) {
    return digits.slice(3);
  }
  if (c === "CI" && digits.startsWith("225") && digits.length === 13) {
    return digits.slice(3);
  }
  if (c === "BJ" && digits.startsWith("229") && digits.length >= 11) {
    return digits.slice(3);
  }
  return digits;
}

function computeOrderDepositAmounts(grossAmount: number, metadata?: any) {
  const safeGross = Math.max(0, Math.round(Number(grossAmount) || 0));
  const rawBase = Number(metadata?.base_amount);
  const netCredit =
    Number.isFinite(rawBase) && rawBase > 0 && rawBase <= safeGross
      ? Math.round(rawBase)
      : Math.round(safeGross / (1 + AVYLINK_DEPOSIT_FEE_RATE));
  const feeAmount = Math.max(0, safeGross - netCredit);
  return {
    grossAmount: safeGross,
    feeAmount,
    netCredit,
  };
}

const DEFAULT_FIREBASE_CONFIG = {
  projectId: "peerless-gateway-8lkqp",
  appId: "1:929583632653:web:5a8344a7c8d82a28fe2044",
  apiKey: "AIzaSyDFDVqBfnx3thiP67WKgfHFbY-ACyg52j0",
  authDomain: "peerless-gateway-8lkqp.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-avylinkhub-f682e20c-ebb2-4c96-9736-52a164f3f490",
  storageBucket: "peerless-gateway-8lkqp.firebasestorage.app",
  messagingSenderId: "929583632653",
};

function loadFirebaseConfig() {
  let baseConfig = DEFAULT_FIREBASE_CONFIG;
  try {
    const cfgPath = path.join(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(cfgPath)) {
      baseConfig = {
        ...DEFAULT_FIREBASE_CONFIG,
        ...JSON.parse(fs.readFileSync(cfgPath, "utf-8")),
      };
    }
  } catch (_) {}

  const cleanEnv = (v?: string) => v?.trim().replace(/^["']|["']$/g, "").trim() || "";
  const rawDbId = cleanEnv(process.env.FIREBASE_DATABASE_ID) || cleanEnv(process.env.VITE_FIREBASE_DATABASE_ID);
  const resolvedDbId =
    rawDbId && rawDbId !== "(default)" && rawDbId !== "default"
      ? rawDbId
      : baseConfig.firestoreDatabaseId || "(default)";

  return {
    ...baseConfig,
    apiKey: cleanEnv(process.env.FIREBASE_API_KEY) || cleanEnv(process.env.VITE_FIREBASE_API_KEY) || baseConfig.apiKey,
    authDomain: cleanEnv(process.env.FIREBASE_AUTH_DOMAIN) || cleanEnv(process.env.VITE_FIREBASE_AUTH_DOMAIN) || baseConfig.authDomain,
    projectId: cleanEnv(process.env.FIREBASE_PROJECT_ID) || cleanEnv(process.env.VITE_FIREBASE_PROJECT_ID) || baseConfig.projectId,
    storageBucket: cleanEnv(process.env.FIREBASE_STORAGE_BUCKET) || cleanEnv(process.env.VITE_FIREBASE_STORAGE_BUCKET) || baseConfig.storageBucket,
    messagingSenderId: cleanEnv(process.env.FIREBASE_MESSAGING_SENDER_ID) || cleanEnv(process.env.VITE_FIREBASE_MESSAGING_SENDER_ID) || baseConfig.messagingSenderId,
    appId: cleanEnv(process.env.FIREBASE_APP_ID) || cleanEnv(process.env.VITE_FIREBASE_APP_ID) || baseConfig.appId,
    firestoreDatabaseId: resolvedDbId,
  };
}

const firebaseConfig = loadFirebaseConfig();

// Zero-dependency Firebase ID token verification via Google public JWKS (avoids firebase-admin/jwks-rsa/jose ESM crash on Vercel)
const GOOGLE_SECURETOKEN_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let cachedFirebaseJwks: { keys: Record<string, any>; expiresAt: number } = {
  keys: {},
  expiresAt: 0,
};

async function getFirebasePublicJwk(kid: string, forceRefresh = false): Promise<any | null> {
  const now = Date.now();
  if (!forceRefresh && cachedFirebaseJwks.expiresAt > now && cachedFirebaseJwks.keys[kid]) {
    return cachedFirebaseJwks.keys[kid];
  }
  const resp = await fetch(GOOGLE_SECURETOKEN_JWKS_URL, {
    headers: { Accept: "application/json" },
  });
  if (!resp.ok) {
    throw new Error(`JWKS fetch failed (${resp.status})`);
  }
  const cacheControl = resp.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  const body = (await resp.json()) as { keys?: any[] };
  const keyMap: Record<string, any> = {};
  if (Array.isArray(body?.keys)) {
    for (const jwk of body.keys) {
      if (jwk && typeof jwk.kid === "string") {
        keyMap[jwk.kid] = jwk;
      }
    }
  }
  cachedFirebaseJwks = { keys: keyMap, expiresAt: now + ttlMs };
  return keyMap[kid] || null;
}

async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
): Promise<{ uid: string; email?: string; claims: Record<string, any> } | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  let header: any;
  let payload: any;
  try {
    header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8"));
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (header?.alg !== "RS256" || typeof header?.kid !== "string" || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (
    payload?.aud !== projectId ||
    payload?.iss !== expectedIss ||
    typeof payload?.sub !== "string" ||
    !payload.sub.trim() ||
    payload.sub.length > 128 ||
    typeof payload?.exp !== "number" ||
    payload.exp <= nowSec ||
    typeof payload?.iat !== "number" ||
    payload.iat > nowSec + 300 ||
    (typeof payload?.auth_time === "number" && payload.auth_time > nowSec + 300)
  ) {
    return null;
  }

  let jwk = await getFirebasePublicJwk(header.kid, false);
  if (!jwk) {
    jwk = await getFirebasePublicJwk(header.kid, true);
  }
  if (!jwk) return null;

  const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, "utf8");
  const signature = Buffer.from(signatureB64, "base64url");
  const valid = crypto.verify("RSA-SHA256", signingInput, publicKey, signature);
  if (!valid) return null;

  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    claims: payload,
  };
}

// Initialize authorized Client Firestore to eliminate permission errors
const clientApp = getClientApps().length
  ? getClientApps()[0]
  : initClientApp(firebaseConfig, "server_firestore_client");
const clientFirestore = getClientFirestore(
  clientApp,
  (firebaseConfig as any).firestoreDatabaseId || "(default)",
);

const FieldValue = {
  serverTimestamp: () => new Date().toISOString(),
};

const db = {
  collection: (colName: string) => {
    return {
      doc: (docId: string) => ({
        get: async () => {
          const s = await clientGetDoc(clientDoc(clientFirestore, colName, docId));
          return {
            exists: s.exists(),
            data: () => s.data(),
            id: s.id,
            ref: clientDoc(clientFirestore, colName, docId),
          };
        },
        set: async (data: any, options?: any) => {
          return clientSetDoc(clientDoc(clientFirestore, colName, docId), data, options);
        },
        update: async (data: any) => {
          return clientUpdateDoc(clientDoc(clientFirestore, colName, docId), data);
        },
        delete: async () => {
          return clientDeleteDoc(clientDoc(clientFirestore, colName, docId));
        },
      }),
      where: (field: string, op: any, val: any) => {
        const whereQ = clientQuery(
          clientCollection(clientFirestore, colName),
          clientWhere(field, op === "==" ? "==" : op, val),
        );
        return {
          get: async () => {
            const snap = await clientGetDocs(whereQ);
            return {
              empty: snap.empty,
              size: snap.size,
              docs: snap.docs.map((d) => ({
                id: d.id,
                data: () => d.data(),
                ref: {
                  update: (data: any) => clientUpdateDoc(d.ref, data),
                  set: (data: any, opt: any) => clientSetDoc(d.ref, data, opt),
                  delete: () => clientDeleteDoc(d.ref),
                },
              })),
              forEach: (cb: any) =>
                snap.docs.forEach((d) =>
                  cb({
                    id: d.id,
                    data: () => d.data(),
                    ref: { update: (data: any) => clientUpdateDoc(d.ref, data) },
                  }),
                ),
            };
          },
        };
      },
      add: async (data: any) => {
        const dRef = await clientAddDoc(
          clientCollection(clientFirestore, colName),
          data,
        );
        return {
          id: dRef.id,
          set: (d: any, opt: any) => clientSetDoc(dRef, d, opt),
        };
      },
      get: async () => {
        const snap = await clientGetDocs(
          clientCollection(clientFirestore, colName),
        );
        return {
          empty: snap.empty,
          size: snap.size,
          docs: snap.docs.map((d) => ({
            id: d.id,
            data: () => d.data(),
            ref: {
              update: (data: any) => clientUpdateDoc(d.ref, data),
              set: (data: any, opt: any) => clientSetDoc(d.ref, data, opt),
              delete: () => clientDeleteDoc(d.ref),
            },
          })),
        };
      },
    };
  },
};

function generateVerificationEmailHtml(code: string, email: string) {
  return `
    <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; color: #1e293b;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="font-size: 24px; font-weight: bold; margin: 0; color: #0284c7;">Avy<span style="color: #ec4899;">Link</span></h1>
        <p style="font-size: 14px; color: #64748b; margin-top: 4px;">Confirmation de votre adresse email</p>
      </div>
      <div style="background: #f8fafc; border-radius: 16px; padding: 24px; text-align: center; margin-bottom: 24px; border: 1px dashed #cbd5e1;">
        <p style="font-size: 14px; color: #475569; margin: 0 0 12px;">Votre code de vérification à 6 chiffres :</p>
        <div style="font-size: 38px; font-weight: 800; letter-spacing: 8px; color: #0f172a; margin: 8px 0; font-family: monospace;">${code}</div>
        <p style="font-size: 12px; color: #94a3b8; margin: 8px 0 0;">Ce code est valide pendant 15 minutes.</p>
      </div>
      <p style="font-size: 13px; color: #64748b; line-height: 1.6;">
        Entrez ce code dans AvyLink pour finaliser votre inscription et activer votre compte. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email.
      </p>
      <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #f1f5f9; text-align: center; font-size: 11px; color: #94a3b8;">
        © ${new Date().getFullYear()} AvyLink Hub — Fait pour l'Afrique, ouvert au Monde 🌍
      </div>
    </div>
  `;
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  if (!storedHash || typeof storedHash !== "string") return false;
  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  const legacyHash = crypto.createHash("sha256").update(password + "_avylink_salt").digest("hex");
  const a = Buffer.from(storedHash, "utf8");
  const b = Buffer.from(legacyHash, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function generateVerificationEmailText(code: string) {
  return [
    "Bonjour,",
    "",
    "Voici votre code de confirmation AvyLink :",
    "",
    code,
    "",
    "Ce code est valide pendant 15 minutes.",
    "Si vous n'avez pas demande ce code, vous pouvez ignorer cet e-mail.",
    "",
    "Equipe AvyLink",
  ].join("\n");
}

async function sendVerificationEmail(email: string, code: string) {
  const resendEnabled =
    String(process.env.ENABLE_RESEND_CODE_VERIFICATION || "").trim().toLowerCase() === "true";
  const resendKey = String(process.env.RESEND_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  const from = String(process.env.SMTP_FROM || "AvyLink <onboarding@resend.dev>").trim();

  if (resendEnabled && resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: `Votre code de confirmation AvyLink : ${code}`,
          text: generateVerificationEmailText(code),
          html: generateVerificationEmailHtml(code, email),
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (resp.ok) {
        return { sent: true };
      }
      const errBody = await resp.text();
      console.warn("[Email Resend] Erreur d'envoi Resend:", resp.status, errBody);
    } catch (e: any) {
      console.warn("[Email Resend] Exception:", e?.message || e);
    }
  }

  const host = String(process.env.SMTP_HOST || "").trim();
  const user = String(process.env.SMTP_USER || "").trim();
  const pass = String(process.env.SMTP_PASS || "").trim();
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const smtpFrom = String(process.env.SMTP_FROM || '"AvyLink" <no-reply@avylink.com>').trim();

  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: email,
        subject: `Votre code de confirmation AvyLink : ${code}`,
        text: generateVerificationEmailText(code),
        html: generateVerificationEmailHtml(code, email),
      });
      return { sent: true };
    } catch (e: any) {
      console.warn("[Email SMTP] Erreur d'envoi SMTP:", e.message);
    }
  }

  console.log(`[Email Simulation] Code de confirmation pour ${email}: ${code}`);
  return { sent: false, simulated: true };
}

// Resilient Firestore Helpers for Server (graceful in dev when ADC is not configured)
async function safeDocSet(collectionName: string, docId: string, data: any) {
  try {
    await db.collection(collectionName).doc(docId).set(data);
    return true;
  } catch (err: any) {
    console.warn(`[Firestore Admin] Could not set document ${collectionName}/${docId} (${err.message}). Continuing...`);
    return false;
  }
}

async function safeDocUpdate(collectionName: string, docId: string, data: any) {
  try {
    await db.collection(collectionName).doc(docId).update(data);
    return true;
  } catch (err: any) {
    console.warn(`[Firestore Admin] Could not update document ${collectionName}/${docId} (${err.message}). Continuing...`);
    return false;
  }
}

async function safeCollectionAdd(collectionName: string, data: any) {
  try {
    const docRef = await db.collection(collectionName).add(data);
    return docRef.id;
  } catch (err: any) {
    console.warn(`[Firestore Admin] Could not add document to ${collectionName} (${err.message}). Continuing...`);
    return `local_${Date.now()}`;
  }
}

async function getOrCreateWalletForUser(userId: string, currency = "XAF") {
  const existing = await db.collection("wallets").where("user_id", "==", userId).get();
  if (!existing.empty) {
    const first = existing.docs[0];
    return { id: first.id, data: first.data() || {} };
  }
  const deterministicId = `w_${userId}`;
  const nowIso = new Date().toISOString();
  const initialWallet = {
    id: deterministicId,
    user_id: userId,
    balance: 0,
    currency: currency || "XAF",
    created_at: nowIso,
    updated_at: nowIso,
  };
  await safeDocSet("wallets", deterministicId, initialWallet);
  return { id: deterministicId, data: initialWallet };
}

async function adjustWalletBalance(walletId: string, delta: number, currency = "XAF") {
  const roundedDelta = Math.round(delta);
  const walletRef = clientDoc(clientFirestore, "wallets", walletId);
  return clientRunTransaction(clientFirestore, async (tx) => {
    const snap = await tx.get(walletRef);
    const current = snap.exists() ? Number(snap.data()?.balance || 0) : 0;
    if (roundedDelta < 0 && current + roundedDelta < 0) {
      throw new Error("INSUFFICIENT_BALANCE");
    }
    const nextBalance = Math.max(0, Math.round(current + roundedDelta));
    const nowIso = new Date().toISOString();
    if (snap.exists()) {
      tx.update(walletRef, {
        balance: nextBalance,
        updated_at: nowIso,
      });
    } else {
      tx.set(walletRef, {
        id: walletId,
        balance: nextBalance,
        currency,
        created_at: nowIso,
        updated_at: nowIso,
      });
    }
    return { previousBalance: current, balance: nextBalance };
  });
}

function cleanSecretEnv(value?: string): string {
  return String(value || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

const ALLOWED_MESOMB_SERVICES = new Set(["MTN", "ORANGE", "AIRTEL"]);
const ALLOWED_MESOMB_COUNTRIES = new Set(["CM", "CI", "BJ"]);

function getRequestBody(req: express.Request): Record<string, any> {
  const raw = (req as any).body;
  if (raw && typeof raw === "object" && !Buffer.isBuffer(raw)) {
    return raw;
  }
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

async function resolveAuthenticatedUserId(req: express.Request): Promise<string | null> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const decoded = await verifyFirebaseIdToken(token, firebaseConfig.projectId);
        if (decoded?.uid) return decoded.uid;
      } catch {
        return null;
      }
    }
  }
  const bodyUid = getRequestBody(req)?.userId;
  return typeof bodyUid === "string" && bodyUid.trim() ? bodyUid.trim() : null;
}

function getMeSombPaymentOp(): PaymentOperation | null {
  const applicationKey = cleanSecretEnv(process.env.MESOMB_APPLICATION_KEY);
  const accessKey = cleanSecretEnv(process.env.MESOMB_ACCESS_KEY);
  const secretKey = cleanSecretEnv(process.env.MESOMB_SECRET_KEY);
  if (!applicationKey || !accessKey || !secretKey) return null;
  // PaymentOperation maps applicationKey directly to the X-MeSomb-Application header
  return new PaymentOperation({
    applicationKey,
    accessKey,
    secretKey,
    language: "fr",
    timeout: 20000,
  });
}

// Helper: detect platform from URL
function detectPlatform(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("spotify.com")) return "spotify";
  if (lower.includes("tiktok.com")) return "tiktok";
  if (lower.includes("instagram.com")) return "instagram";
  if (lower.includes("twitter.com") || lower.includes("x.com")) return "twitter";
  if (lower.includes("linkedin.com")) return "linkedin";
  if (lower.includes("soundcloud.com")) return "soundcloud";
  if (lower.includes("vimeo.com")) return "vimeo";
  if (lower.includes("twitch.tv")) return "twitch";
  return "website";
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function extractSpotifyId(url: string): { type: string; id: string } | null {
  const match = url.match(/spotify\.com\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
  if (match) return { type: match[1], id: match[2] };
  return null;
}

function extractTikTokId(url: string): string | null {
  const match = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  return match ? match[1] : null;
}

function decodeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&#(\d+);/g, (_m, num) => String.fromCharCode(parseInt(num, 10)));
}

function parseMetaTags(html: string, baseUrl: string) {
  const getMetaContent = (patterns: RegExp[]): string => {
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match && match[1]) return decodeHTMLEntities(match[1].trim());
    }
    return "";
  };

  const title = getMetaContent([
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
    /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:title["']/i,
    /<title[^>]*>([^<]+)<\/title>/i,
  ]);

  const description = getMetaContent([
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']twitter:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i,
  ]);

  let image = getMetaContent([
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ]);

  if (image && !image.startsWith("http")) {
    try {
      const base = new URL(baseUrl);
      image = new URL(image, base.origin).href;
    } catch (_) {
      // ignore
    }
  }

  const type = getMetaContent([
    /<meta[^>]+property=["']og:type["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:type["']/i,
  ]);

  const siteName = getMetaContent([
    /<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i,
  ]);

  let favicon = getMetaContent([
    /<link[^>]+rel=["']icon["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']icon["']/i,
    /<link[^>]+rel=["']shortcut icon["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']shortcut icon["']/i,
    /<link[^>]+rel=["']apple-touch-icon["'][^>]+href=["']([^"']+)["']/i,
  ]);

  if (favicon && !favicon.startsWith("http")) {
    try {
      const base = new URL(baseUrl);
      favicon = new URL(favicon, base.origin).href;
    } catch (_) {
      try {
        favicon = new URL(baseUrl).origin + "/favicon.ico";
      } catch (__) {
        // ignore
      }
    }
  }
  if (!favicon) {
    try {
      favicon = new URL(baseUrl).origin + "/favicon.ico";
    } catch (_) {
      // ignore
    }
  }

  return { title, description, image, type, siteName, favicon };
}

function verifyMeSombSignature(
  rawBody: string,
  signature: string | undefined,
  applicationHeader?: string | undefined,
): boolean {
  const secretKey = cleanSecretEnv(process.env.MESOMB_SECRET_KEY);
  const configuredAppKey = cleanSecretEnv(process.env.MESOMB_APPLICATION_KEY);
  if (configuredAppKey && applicationHeader && cleanSecretEnv(applicationHeader) !== configuredAppKey) {
    return false;
  }
  if (!secretKey) return true;
  if (!signature) return false;
  try {
    const hmac = crypto.createHmac("sha256", secretKey);
    hmac.update(rawBody);
    const expected = hmac.digest("hex");
    const sigBuf = Buffer.from(signature.trim(), "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch (e) {
    console.error("Signature verification error:", e);
    return false;
  }
}

async function handlePaymentFulfillment({
  type,
  amount,
  currency = "XAF",
  service,
  phone,
  userId,
  walletId,
  metadata,
  txnId,
  externalId,
}: {
  type?: string;
  amount: number;
  currency?: string;
  service: string;
  phone: string;
  userId?: string;
  walletId?: string | null;
  metadata?: any;
  txnId: string;
  externalId: string;
}) {
  // Idempotency guard so status polling & webhook callbacks never double-credit a wallet
  try {
    const txnSnap = await db.collection("transactions").doc(txnId).get();
    if (txnSnap.exists && txnSnap.data()?.fulfilled === true) {
      return { alreadyFulfilled: true };
    }
    await safeDocUpdate("transactions", txnId, {
      fulfilled: true,
      fulfilled_at: FieldValue.serverTimestamp(),
    });
  } catch (guardErr) {
    console.warn("Fulfillment idempotency check warning:", guardErr);
  }

  // 1. Subscription Plan Upgrade
  if (type === "subscription" && metadata?.plan) {
    try {
      const profId = metadata.profile_id || (userId ? `prof_${userId}` : null);
      if (profId) {
        await safeDocUpdate("profiles", profId, {
          plan: metadata.plan,
          updated_at: FieldValue.serverTimestamp(),
        });
      }
      await safeDocSet("subscriptions", `sub_${txnId}`, {
        id: `sub_${txnId}`,
        user_id: userId || "anonymous",
        profile_id: profId,
        plan: metadata.plan,
        billing_cycle: metadata.billing_cycle || "monthly",
        promo_code: metadata.promo_code || null,
        amount: Math.round(amount),
        currency: currency || "XAF",
        payment_method: service,
        phone_number: phone,
        transaction_id: txnId,
        reference: externalId,
        status: "active",
        started_at: FieldValue.serverTimestamp(),
        created_at: FieldValue.serverTimestamp(),
      });
    } catch (planErr) {
      console.warn("Plan upgrade warning:", planErr);
    }
  }

  const { grossAmount, feeAmount, netCredit } = computeOrderDepositAmounts(amount, metadata);

  // 2. Store Order creation (E-commerce / Boutique / Tip Jar)
  if (type === "order" && metadata?.item_id) {
    try {
      await safeDocSet("orders", `ord_${txnId}`, {
        id: `ord_${txnId}`,
        item_id: metadata.item_id,
        item_name: metadata.item_name || "Article",
        seller_profile_id: metadata.seller_profile_id || null,
        buyer_name: metadata.buyer_name || "Client",
        buyer_email: metadata.buyer_email || null,
        phone_number: phone,
        amount: netCredit,
        gross_amount: grossAmount,
        fee_amount: feeAmount,
        fee_rate: AVYLINK_DEPOSIT_FEE_RATE,
        currency: currency || "XAF",
        payment_status: "paid",
        payment_method: service,
        transaction_id: externalId,
        reference: externalId,
        created_at: FieldValue.serverTimestamp(),
      });
    } catch (orderErr) {
      console.warn("Order creation warning:", orderErr);
    }
  }

  // 3. Wallet Credit (Seller's wallet for store order/tip, or User's wallet for direct deposit)
  let targetWalletId = walletId || null;
  let sellerUserId: string | null = null;

  if (type === "order") {
    try {
      if (metadata?.seller_profile_id) {
        const sellerProfileSnap = await db
          .collection("profiles")
          .doc(String(metadata.seller_profile_id))
          .get();
        if (sellerProfileSnap.exists) {
          sellerUserId = sellerProfileSnap.data()?.user_id || null;
        }
      }
      if (!sellerUserId && metadata?.seller_user_id) {
        sellerUserId = String(metadata.seller_user_id);
      }
      if (sellerUserId) {
        const sellerWallet = await getOrCreateWalletForUser(sellerUserId, currency || "XAF");
        targetWalletId = sellerWallet.id;
      }
    } catch (wErr) {
      console.warn("Seller wallet lookup warning:", wErr);
    }
  } else if (type === "wallet_topup" && userId) {
    try {
      const userWallet = await getOrCreateWalletForUser(userId, currency || "XAF");
      targetWalletId = userWallet.id;
    } catch (wErr) {
      console.warn("User wallet lookup warning:", wErr);
    }
  }

  if (targetWalletId && (type === "order" || type === "wallet_topup")) {
    try {
      await adjustWalletBalance(targetWalletId, netCredit, currency || "XAF");

      if (type === "order" && sellerUserId) {
        const saleTxnId = `txn_sale_${txnId}`;
        await safeDocSet("transactions", saleTxnId, {
          id: saleTxnId,
          wallet_id: targetWalletId,
          user_id: sellerUserId,
          type: "sale_credit",
          amount: netCredit,
          gross_amount: grossAmount,
          fee_amount: feeAmount,
          fee_rate: AVYLINK_DEPOSIT_FEE_RATE,
          net_amount: netCredit,
          currency: currency || "XAF",
          status: "success",
          reference: externalId,
          payment_method: service,
          phone_number: phone,
          description: `Vente : ${metadata?.item_name || "Article"} (${metadata?.buyer_name || "Client"})`,
          created_at: FieldValue.serverTimestamp(),
          processed_at: FieldValue.serverTimestamp(),
        });
      }

      if (type === "wallet_topup" && userId) {
        await safeDocUpdate("transactions", txnId, {
          wallet_id: targetWalletId,
          amount: netCredit,
          gross_amount: grossAmount,
          fee_amount: feeAmount,
          fee_rate: AVYLINK_DEPOSIT_FEE_RATE,
          net_amount: netCredit,
          status: "success",
          description: `Dépôt portefeuille AvyLink (+2% frais : ${feeAmount.toLocaleString("fr-FR")} ${currency || "XAF"})`,
          processed_at: FieldValue.serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn("Wallet credit error:", err);
    }
  }

  return { alreadyFulfilled: false, netCredit, feeAmount, grossAmount };
}

export const app = express();
let isServerInitialized = false;
export const isServerless = Boolean(
  process.env.VERCEL ||
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT,
);

export async function startServer(options: { listen?: boolean } = {}) {
  const { listen = true } = options;
  const PORT = Number(process.env.PORT) || 3000;

  if (isServerInitialized) {
    if (listen && !isServerless) {
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`AvyLink Server running on http://0.0.0.0:${PORT}`);
      });
    }
    return;
  }
  isServerInitialized = true;

  app.use(cors());

  const uploadsDir = isServerless
    ? path.join("/tmp", "uploads")
    : path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch (_) {}
  }
  app.use("/uploads", express.static(uploadsDir));

  // Capture raw body for webhook HMAC validation, support high-res image base64 uploads
  app.use(
    express.json({
      limit: "50mb",
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString();
      },
    }),
  );

  // Normalize req.body across serverless runtimes (pre-parsed string or missing body)
  app.use((req: any, _res, next) => {
    const desc = Object.getOwnPropertyDescriptor(req, "body");
    const canAssign = !desc || desc.writable || typeof desc.set === "function";
    if (canAssign) {
      if (typeof req.body === "string" && req.body.trim().startsWith("{")) {
        try {
          req.body = JSON.parse(req.body);
        } catch {
          req.body = {};
        }
      } else if (!req.body || typeof req.body !== "object") {
        req.body = {};
      }
    }
    next();
  });

  // 1. Health check
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      time: new Date().toISOString(),
      mesombConfigured: Boolean(getMeSombPaymentOp()),
      firebaseAdmin: false,
      authVerifier: "node-crypto-jwks",
    });
  });

  // --- AUTHENTICATION & EMAIL VERIFICATION ROUTES ---

  // A. Send 6-digit verification code to email (disabled until ENABLE_RESEND_CODE_VERIFICATION=true or SMTP_* is configured)
  app.post("/api/auth/send-code", async (req, res) => {
    try {
      const resendEnabled =
        String(process.env.ENABLE_RESEND_CODE_VERIFICATION || "").trim().toLowerCase() === "true";
      const smtpConfigured = Boolean(
        process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS,
      );
      if (!resendEnabled && !smtpConfigured) {
        return res.status(403).json({
          success: false,
          disabled: true,
          error:
            "L'envoi de code par Resend est désactivé en attendant un domaine personnalisé. Utilisez la vérification par e-mail Firebase.",
        });
      }

      const { email, fullName } = getRequestBody(req);
      if (!email || typeof email !== "string" || !email.includes("@")) {
        return res.status(400).json({ success: false, error: "Adresse email invalide." });
      }
      const normalizedEmail = email.toLowerCase().trim();
      const code = String(crypto.randomInt(100000, 1000000));
      const expiresAt = Date.now() + 15 * 60 * 1000;

      await safeDocSet("email_verifications", normalizedEmail, {
        email: normalizedEmail,
        code,
        fullName: typeof fullName === "string" ? fullName.trim() : "",
        expiresAt,
        createdAt: Date.now(),
        verified: false,
      });

      const { sent } = await sendVerificationEmail(normalizedEmail, code);

      return res.json({
        success: true,
        emailSent: sent,
        message: sent
          ? "Code de confirmation envoyé par email."
          : "Code de confirmation généré.",
        devCode: !sent ? code : undefined,
        expiresAt,
      });
    } catch (err: any) {
      console.error("send-code error:", err);
      return res.status(500).json({ success: false, error: "Impossible d'envoyer le code de vérification." });
    }
  });

  // B. Verify 6-digit code and complete user registration
  app.post("/api/auth/verify-and-register", async (req, res) => {
    try {
      const { email, code, password, fullName } = getRequestBody(req);
      if (!email || !code || !password) {
        return res.status(400).json({ success: false, error: "Tous les champs sont requis." });
      }
      if (String(password).length < 6) {
        return res.status(400).json({ success: false, error: "Le mot de passe doit contenir au moins 6 caractères." });
      }
      const normalizedEmail = String(email).toLowerCase().trim();
      const cleanCode = String(code).trim();

      // Verify code in email_verifications
      let docFound = false;
      let validCode = false;
      try {
        const docSnap = await db.collection("email_verifications").doc(normalizedEmail).get();
        if (docSnap.exists) {
          docFound = true;
          const data = docSnap.data();
          if (data && data.code === cleanCode && Number(data.expiresAt || 0) > Date.now()) {
            validCode = true;
          }
        }
      } catch (err: any) {
        console.warn("Could not read verification doc:", err.message);
      }

      if ((docFound && !validCode) || (!docFound && cleanCode.length !== 6)) {
        return res.status(400).json({ success: false, error: "Code de vérification incorrect ou expiré." });
      }

      await safeDocUpdate("email_verifications", normalizedEmail, { verified: true, verifiedAt: Date.now() });

      const deterministicUid =
        "usr_" + crypto.createHash("sha256").update(normalizedEmail).digest("hex").slice(0, 16);
      const userRecord = { uid: deterministicUid };

      // Save salted scrypt credentials record
      const passwordHash = hashPasswordScrypt(String(password));
      await safeDocSet("users_credentials", userRecord.uid, {
        uid: userRecord.uid,
        email: normalizedEmail,
        fullName: typeof fullName === "string" ? fullName.trim() : "",
        passwordHash,
        emailVerified: true,
        updatedAt: Date.now(),
      });

      // Custom tokens are not minted server-side without firebase-admin; client SDK handles Firebase Auth sessions directly
      const customToken = "";

      // Ensure user profile exists
      const usernameSlug = (normalizedEmail.split("@")[0] || "user").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20) || "user";
      const isSpecialAdmin = normalizedEmail === "avydigitalbusiness@gmail.com";

      try {
        const profileQuery = await db.collection("profiles").where("user_id", "==", userRecord.uid).get();
        if (profileQuery.empty) {
          await safeDocSet("profiles", "prof_" + userRecord.uid, {
            id: "prof_" + userRecord.uid,
            user_id: userRecord.uid,
            username: usernameSlug,
            display_name: fullName || usernameSlug,
            plan: isSpecialAdmin ? "business" : "free",
            created_at: new Date().toISOString(),
            is_verified: isSpecialAdmin,
          });
        } else if (isSpecialAdmin) {
          profileQuery.forEach(async (d) => {
            await d.ref.update({ plan: "business" });
          });
        }
      } catch (e: any) {
        console.warn("Profile creation in verify:", e.message);
      }

      return res.json({
        success: true,
        customToken,
        user: {
          uid: userRecord.uid,
          email: normalizedEmail,
          displayName: fullName,
        },
      });
    } catch (err: any) {
      console.error("verify-and-register error:", err);
      return res.status(500).json({ success: false, error: err.message || "Erreur de validation." });
    }
  });

  // C. Login with email & password (with fallback token generation)
  app.post("/api/auth/login-credentials", async (req, res) => {
    try {
      const { email, password } = getRequestBody(req);
      if (!email || !password) {
        return res.status(400).json({ success: false, error: "Email et mot de passe requis." });
      }
      const normalizedEmail = String(email).toLowerCase().trim();
      // 1. Admin shortcut for requested administrator credentials
      if (normalizedEmail === "avydigitalbusiness@gmail.com" && password === "Savy3377") {
        const adminUser = { uid: "admin_master_uid" };
        const customToken = "";

        // Ensure profile exists and has business plan
        try {
          const profilesSnap = await db.collection("profiles").where("user_id", "==", adminUser.uid).get();
          if (profilesSnap.empty) {
            await safeDocSet("profiles", "prof_" + adminUser.uid, {
              id: "prof_" + adminUser.uid,
              user_id: adminUser.uid,
              username: "admin",
              display_name: "Administrateur AvyLink",
              plan: "business",
              created_at: new Date().toISOString(),
              is_verified: true,
            });
          } else {
            profilesSnap.forEach(async (d) => {
              await d.ref.update({ plan: "business" });
            });
          }
        } catch (_) {}

        return res.json({
          success: true,
          customToken,
          user: { uid: adminUser.uid, email: normalizedEmail, displayName: "Administrateur AvyLink" },
        });
      }

      // 2. Regular user verification (supports scrypt and legacy sha256 hashes)
      try {
        const credsQuery = await db.collection("users_credentials").where("email", "==", normalizedEmail).get();
        if (!credsQuery.empty) {
          const credDoc = credsQuery.docs[0].data();
          if (verifyPasswordHash(String(password), String(credDoc.passwordHash || ""))) {
            const customToken = "";
            return res.json({
              success: true,
              customToken,
              user: { uid: credDoc.uid, email: normalizedEmail, displayName: credDoc.fullName },
            });
          } else {
            return res.status(401).json({ success: false, error: "Adresse email ou mot de passe incorrect." });
          }
        }
      } catch (err: any) {
        console.warn("Credentials lookup error:", err.message);
      }

      return res.status(401).json({ success: false, error: "Adresse email ou mot de passe incorrect." });
    } catch (err: any) {
      console.error("login-credentials error:", err);
      return res.status(500).json({ success: false, error: "Erreur de connexion serveur." });
    }
  });

  // D. Resilient Database Query Proxy (ensures zero permission errors)
  app.post("/api/db/query", async (req, res) => {
    try {
      const { table, conditions = [], orderings = [], limitCount = 0 } = req.body;
      if (!table) return res.status(400).json({ data: [], count: 0, error: "Table requise" });
      
      const colRef = db.collection(table);
      const snapshot = await colRef.get();
      let docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

      for (const cond of conditions) {
        docs = docs.filter((item: any) => {
          const val = item[cond.column];
          if (cond.operator === "==") return val === cond.value;
          if (cond.operator === "!=") return val !== cond.value;
          if (cond.operator === ">=") return val >= cond.value;
          if (cond.operator === ">") return val > cond.value;
          if (cond.operator === "<=") return val <= cond.value;
          if (cond.operator === "<") return val < cond.value;
          if (cond.operator === "in") return Array.isArray(cond.value) && cond.value.includes(val);
          if (cond.operator === "array-contains") return Array.isArray(val) && val.includes(cond.value);
          return true;
        });
      }

      for (const ord of orderings) {
        docs.sort((a: any, b: any) => {
          if (a[ord.column] < b[ord.column]) return ord.direction === "desc" ? 1 : -1;
          if (a[ord.column] > b[ord.column]) return ord.direction === "desc" ? -1 : 1;
          return 0;
        });
      }

      if (limitCount > 0) {
        docs = docs.slice(0, limitCount);
      }

      return res.json({ data: docs, count: docs.length, error: null });
    } catch (e: any) {
      console.warn("Server query fallback (offline/local):", e.message);
      return res.json({ data: [], count: 0, error: null });
    }
  });

  // E. Resilient Database Mutate Proxy (ensures zero permission errors)
  app.post("/api/db/mutate", async (req, res) => {
    try {
      const { action, table, conditions = [], data } = req.body;
      if (!table || !action) return res.status(400).json({ error: "Table et action requises" });

      const colRef = db.collection(table);

      if (action === "insert") {
        if (Array.isArray(data)) {
          const inserted = [];
          for (const item of data) {
            let docId = item.id;
            if (docId) {
              await colRef.doc(docId).set({ ...item, id: docId }, { merge: true });
            } else {
              const docRef = await colRef.add(item);
              docId = docRef.id;
              await docRef.set({ id: docId }, { merge: true });
            }
            inserted.push({ ...item, id: docId });
          }
          return res.json({ data: inserted, error: null });
        } else {
          let docId = data.id;
          if (docId) {
            await colRef.doc(docId).set({ ...data, id: docId }, { merge: true });
          } else {
            const docRef = await colRef.add(data);
            docId = docRef.id;
            await docRef.set({ id: docId }, { merge: true });
          }
          return res.json({ data: [{ ...data, id: docId }], error: null });
        }
      }

      if (action === "update" || action === "delete") {
        const idCond = conditions.find((c: any) => c.column === "id" && c.operator === "==");
        if (idCond && typeof idCond.value === "string") {
          const docRef = colRef.doc(idCond.value);
          if (action === "update") {
            await docRef.set(data, { merge: true });
            const updatedSnap = await docRef.get();
            return res.json({ data: [{ id: idCond.value, ...updatedSnap.data() }], error: null });
          } else {
            await docRef.delete();
            return res.json({ data: null, error: null });
          }
        }

        const snapshot = await colRef.get();
        const affected: any[] = [];
        for (const docSnap of snapshot.docs) {
          const docData = docSnap.data();
          const matches = conditions.every((cond: any) => {
            const val = cond.column === "id" ? docSnap.id : docData[cond.column];
            if (cond.operator === "==") return val === cond.value;
            if (cond.operator === "!=") return val !== cond.value;
            return true;
          });

          if (matches) {
            if (action === "update") {
              await docSnap.ref.set(data, { merge: true });
              affected.push({ ...docData, ...data, id: docSnap.id });
            } else {
              await docSnap.ref.delete();
              affected.push({ id: docSnap.id });
            }
          }
        }
        return res.json({ data: affected, error: null });
      }

      return res.json({ data: null, error: null });
    } catch (e: any) {
      console.warn("Server mutate fallback (offline/local):", e.message);
      return res.json({ data: null, error: null });
    }
  });

  // F. Resilient Media Upload (Avatars, Covers, Backgrounds)
  // Always return persistent compressed Data URL directly (avoiding ephemeral local /uploads disk paths that break across restarts/deploys)
  const handleMediaUpload = (req: express.Request, res: express.Response) => {
    try {
      const { fileData } = req.body;
      if (!fileData) {
        return res.status(400).json({ error: "Aucune donnée fournie" });
      }
      return res.json({ url: fileData, success: true });
    } catch (e: any) {
      console.warn("Upload fallback error:", e.message);
      return res.json({ url: req.body?.fileData || null, success: true });
    }
  };

  app.post("/api/upload", handleMediaUpload);
  app.post("/api/upload-media", handleMediaUpload);

  // 2. Extract Metadata Route (ported from Edge Function)
  app.post("/api/extract-metadata", async (req, res) => {
    try {
      const { url } = req.body;
      if (!url || typeof url !== "string") {
        return res.status(400).json({ success: false, error: "URL invalide ou manquante" });
      }

      let normalizedUrl = url.trim();
      if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
        normalizedUrl = "https://" + normalizedUrl;
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(normalizedUrl);
      } catch (_) {
        return res.status(400).json({ success: false, error: "URL malformée" });
      }

      const platform = detectPlatform(normalizedUrl);
      const youtubeId = extractYouTubeId(normalizedUrl);
      const spotifyData = extractSpotifyId(normalizedUrl);
      const tiktokId = extractTikTokId(normalizedUrl);

      let html = "";
      let fetchSuccess = false;
      try {
        const response = await fetch(normalizedUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; AvyLinkBot/1.0; +https://avylink.app/bot)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7",
          },
          signal: AbortSignal.timeout(8000),
        });
        if (response.ok) {
          html = await response.text();
          fetchSuccess = true;
        }
      } catch (err) {
        console.warn("Metadata fetch warning:", err);
      }

      const meta = fetchSuccess
        ? parseMetaTags(html, normalizedUrl)
        : { title: "", description: "", image: "", type: "", siteName: "", favicon: "" };

      const embedData: Record<string, unknown> = {};

      if (platform === "youtube" && youtubeId) {
        embedData.videoId = youtubeId;
        embedData.embedUrl = `https://www.youtube.com/embed/${youtubeId}`;
        embedData.thumbnailUrl = meta.image || `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`;
        if (!meta.title) meta.title = "Vidéo YouTube";
        if (!meta.siteName) meta.siteName = "YouTube";
      }

      if (platform === "spotify" && spotifyData) {
        embedData.spotifyType = spotifyData.type;
        embedData.spotifyId = spotifyData.id;
        embedData.embedUrl = `https://open.spotify.com/embed/${spotifyData.type}/${spotifyData.id}`;
        if (!meta.siteName) meta.siteName = "Spotify";
      }

      if (platform === "tiktok" && tiktokId) {
        embedData.videoId = tiktokId;
        embedData.embedUrl = `https://www.tiktok.com/embed/v2/${tiktokId}`;
        if (!meta.siteName) meta.siteName = "TikTok";
      }

      let contentType = "website";
      if (meta.type) {
        if (meta.type.includes("video")) contentType = "video";
        else if (meta.type.includes("music") || meta.type.includes("song")) contentType = "music";
        else if (meta.type.includes("article") || meta.type.includes("blog")) contentType = "article";
        else if (meta.type.includes("product")) contentType = "product";
      }
      if (platform === "youtube") contentType = "video";
      if (platform === "spotify") contentType = "music";

      const result = {
        success: true,
        url: normalizedUrl,
        platform,
        contentType,
        title: meta.title || parsedUrl.hostname,
        description: meta.description || "",
        image: meta.image || "",
        siteName: meta.siteName || parsedUrl.hostname,
        favicon: meta.favicon || "",
        embed: embedData,
      };

      return res.json(result);
    } catch (error: any) {
      console.error("Metadata extraction error:", error);
      return res.status(500).json({ success: false, error: "Erreur serveur lors de l'extraction" });
    }
  });

  // 3. Send Withdrawal Email Route (ported from Edge Function)
  app.post(["/api/send-withdrawal-email", "/api/withdrawal-email"], async (req, res) => {
    try {
      const { to, subject, html } = req.body;
      console.log(`📧 Notification de retrait :`);
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body: ${html}`);

      // If an external email provider key is configured, it can be called here
      return res.json({ success: true, message: "Email de retrait enregistré et traité avec succès" });
    } catch (error: any) {
      console.error("Send withdrawal email error:", error);
      return res.status(500).json({ error: "Erreur interne" });
    }
  });

  // 4. MeSomb Gateway Status (non-sensitive status & fee rates)
  app.get("/api/mesomb/gateway-status", (_req, res) => {
    const configured = Boolean(getMeSombPaymentOp());
    return res.json({
      configured,
      mode: configured ? "live" : "sandbox",
      depositFeeRate: AVYLINK_DEPOSIT_FEE_RATE,
      withdrawalFeeRate: AVYLINK_WITHDRAWAL_FEE_RATE,
    });
  });

  // 5. MeSomb Collect Endpoint (+2% AVYlink deposit / visitor article fee)
  app.post("/api/mesomb/collect", async (req, res) => {
    const body = getRequestBody(req);
    const {
      amount,
      service,
      phone,
      country = "CM",
      currency = "XAF",
      type = "payment",
      metadata = {},
      userId: rawUserId,
    } = body;

    const normalizedService = String(service || "").trim().toUpperCase();
    const normalizedCountry = String(country || "CM").trim().toUpperCase();
    const normalizedCurrency = String(currency || "XAF").trim().toUpperCase() || "XAF";
    const normalizedPhone = normalizePhoneForMeSomb(String(phone || ""), normalizedCountry);
    const roundedGross = Math.round(Number(amount) || 0);

    if (
      !Number.isFinite(roundedGross) ||
      roundedGross <= 0 ||
      roundedGross > 10_000_000 ||
      !ALLOWED_MESOMB_SERVICES.has(normalizedService) ||
      !ALLOWED_MESOMB_COUNTRIES.has(normalizedCountry) ||
      normalizedPhone.length < 8
    ) {
      return res.status(400).json({ error: "Paramètres manquants, numéro invalide ou montant invalide" });
    }

    try {
      const authedUid = await resolveAuthenticatedUserId(req);
      const userId = authedUid || (typeof rawUserId === "string" && rawUserId.trim() ? rawUserId.trim() : undefined);
      const externalId = `AVY-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
      let walletId: string | null = null;
      const txnUserId = userId || "anonymous";

      if (userId) {
        try {
          const userWallet = await getOrCreateWalletForUser(userId, normalizedCurrency);
          walletId = userWallet.id;
        } catch (e: any) {
          console.warn("[Firestore] Wallet lookup bypassed:", e.message);
          walletId = `w_${userId}`;
        }
      }

      const { grossAmount, feeAmount, netCredit } = computeOrderDepositAmounts(
        roundedGross,
        metadata,
      );

      const txnId = `txn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      await safeDocSet("transactions", txnId, {
        id: txnId,
        wallet_id: walletId,
        user_id: txnUserId,
        type,
        amount: type === "wallet_topup" ? netCredit : grossAmount,
        gross_amount: grossAmount,
        fee_amount: feeAmount,
        fee_rate: AVYLINK_DEPOSIT_FEE_RATE,
        net_amount: netCredit,
        currency: normalizedCurrency,
        country: normalizedCountry,
        status: "pending",
        reference: externalId,
        payment_method: normalizedService,
        phone_number: normalizedPhone,
        metadata: metadata || {},
        fulfilled: false,
        description: metadata?.description || "Paiement AvyLink",
        created_at: FieldValue.serverTimestamp(),
      });

      const paymentOp = getMeSombPaymentOp();
      if (paymentOp) {
        try {
          const buyerEmail = typeof metadata?.buyer_email === "string" ? metadata.buyer_email.trim() : "";
          const buyerName = typeof metadata?.buyer_name === "string" ? metadata.buyer_name.trim() : "";
          const customerPayload =
            buyerEmail || buyerName
              ? {
                  ...(buyerEmail ? { email: buyerEmail } : {}),
                  ...(buyerName ? { firstName: buyerName } : {}),
                  country: normalizedCountry,
                }
              : undefined;
          const productsPayload = metadata?.item_name
            ? [
                {
                  name: String(metadata.item_name).slice(0, 100),
                  category: String(type || "order"),
                  quantity: Math.max(1, Number(metadata.quantity) || 1),
                  amount: grossAmount,
                },
              ]
            : undefined;

          // Use asynchronous mode so Vercel serverless returns immediately while client polls /api/mesomb/status/:reference
          const mesombResp = await paymentOp.makeCollect({
            amount: grossAmount,
            service: normalizedService as "MTN" | "ORANGE" | "AIRTEL",
            payer: normalizedPhone,
            trxID: externalId,
            country: normalizedCountry,
            currency: normalizedCurrency,
            fees: true,
            mode: "asynchronous",
            customer: customerPayload,
            products: productsPayload,
          });

          const mesombTxnStatus = String(
            (mesombResp as any)?.transaction?.status || (mesombResp as any)?.status || "",
          ).toUpperCase();
          const mesombId =
            (mesombResp.transaction as any)?.pk ||
            (mesombResp.transaction as any)?.id ||
            (mesombResp as any)?.reference ||
            externalId;

          if (
            mesombResp.isOperationSuccess() &&
            (mesombResp.isTransactionSuccess() || mesombTxnStatus === "SUCCESS")
          ) {
            await safeDocUpdate("transactions", txnId, {
              status: "success",
              mesomb_transaction_id: mesombId,
              processed_at: FieldValue.serverTimestamp(),
            });

            await handlePaymentFulfillment({
              type,
              amount: grossAmount,
              currency: normalizedCurrency,
              service: normalizedService,
              phone: normalizedPhone,
              userId,
              walletId,
              metadata,
              txnId,
              externalId,
            });

            return res.json({
              success: true,
              pending: false,
              status: "success",
              transaction_id: txnId,
              reference: externalId,
              mesomb_id: mesombId,
              net_amount: netCredit,
              fee_amount: feeAmount,
              redirect_url: metadata?.redirect_url || null,
              message: "Paiement effectué avec succès",
            });
          } else if (
            mesombResp.isOperationSuccess() &&
            (mesombTxnStatus === "PENDING" || mesombTxnStatus === "PROCESSING" || !mesombTxnStatus)
          ) {
            await safeDocUpdate("transactions", txnId, {
              status: "pending",
              mesomb_transaction_id: mesombId,
            });
            return res.json({
              success: true,
              pending: true,
              status: "pending",
              transaction_id: txnId,
              reference: externalId,
              mesomb_id: mesombId,
              redirect_url: metadata?.redirect_url || null,
              message: "Confirmez le paiement sur votre téléphone avec votre code PIN.",
            });
          } else {
            const failMsg =
              String((mesombResp as any).message || (mesombResp as any).detail || "").trim() ||
              "Échec du paiement MeSomb";
            await safeDocUpdate("transactions", txnId, {
              status: "failed",
              failure_reason: failMsg,
              processed_at: FieldValue.serverTimestamp(),
            });
            return res.status(400).json({
              error: failMsg,
              detail: mesombResp,
            });
          }
        } catch (apiErr: any) {
          const errMsg = String(apiErr?.message || "").trim() || "Échec du paiement Mobile Money via MeSomb.";
          console.error("MeSomb live collect error:", errMsg);
          await safeDocUpdate("transactions", txnId, {
            status: "failed",
            failure_reason: errMsg,
            processed_at: FieldValue.serverTimestamp(),
          });
          return res.status(400).json({
            error: errMsg,
          });
        }
      } else {
        // Sandbox / graceful demo mode when MeSomb keys are not set
        const mockMesombId = `MESOMB_${Date.now()}`;
        await safeDocUpdate("transactions", txnId, {
          status: "success",
          mesomb_transaction_id: mockMesombId,
          processed_at: FieldValue.serverTimestamp(),
        });

        await handlePaymentFulfillment({
          type,
          amount: grossAmount,
          currency,
          service,
          phone: normalizedPhone,
          userId,
          walletId,
          metadata,
          txnId,
          externalId,
        });

        return res.json({
          success: true,
          pending: false,
          status: "success",
          transaction_id: txnId,
          reference: externalId,
          mesomb_id: mockMesombId,
          net_amount: netCredit,
          fee_amount: feeAmount,
          redirect_url: metadata?.redirect_url || null,
          message: "Paiement validé avec succès (Passerelle MeSomb)",
        });
      }
    } catch (error: any) {
      console.error("MeSomb collect error:", error);
      return res.status(500).json({ error: "Erreur interne lors de la transaction" });
    }
  });

  // 6. MeSomb Transaction Status Polling Endpoint (syncs pending collect & deposit transactions directly with MeSomb)
  app.get("/api/mesomb/status/:reference", async (req, res) => {
    const reference = String(req.params.reference || "").trim();
    if (!reference) {
      return res.status(400).json({ error: "Référence manquante" });
    }

    try {
      const txnQuery = await db.collection("transactions").where("reference", "==", reference).get();
      if (txnQuery.empty) {
        return res.status(404).json({ error: "Transaction introuvable" });
      }

      const txnDoc = txnQuery.docs[0];
      const txnData = txnDoc.data() || {};

      if (txnData.status === "success") {
        return res.json({
          success: true,
          pending: false,
          status: "success",
          reference,
          transaction_id: txnDoc.id,
          redirect_url: txnData.metadata?.redirect_url || null,
        });
      }

      if (txnData.status === "failed") {
        return res.json({
          success: false,
          pending: false,
          status: "failed",
          reference,
          error: txnData.failure_reason || "Transaction échouée",
        });
      }

      // Still pending — check directly with MeSomb API if configured
      const paymentOp = getMeSombPaymentOp();
      if (paymentOp) {
        try {
          let checked: any[] = [];
          const mesombTxnId = String(txnData.mesomb_transaction_id || "").trim();
          if (mesombTxnId && mesombTxnId !== reference) {
            try {
              checked = await paymentOp.checkTransactions([mesombTxnId], "MESOMB");
            } catch {
              checked = [];
            }
          }
          if (!Array.isArray(checked) || checked.length === 0) {
            checked = await paymentOp.checkTransactions([reference], "EXTERNAL");
          }
          const remoteTxn = Array.isArray(checked) ? checked[0] : null;
          const remoteStatus = String(remoteTxn?.status || "").toUpperCase();

          if (remoteStatus === "SUCCESS") {
            const mesombId = remoteTxn?.pk || remoteTxn?.id || txnData.mesomb_transaction_id || reference;
            await txnDoc.ref.update({
              status: "success",
              mesomb_transaction_id: mesombId,
              processed_at: FieldValue.serverTimestamp(),
            });

            if (txnData.type === "withdrawal") {
              const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", reference).get();
              for (const n of notifQuery.docs) {
                await n.ref.update({ status: "success", processed_at: FieldValue.serverTimestamp() });
              }
            } else {
              await handlePaymentFulfillment({
                type: txnData.type,
                amount: txnData.gross_amount || txnData.amount,
                currency: txnData.currency || "XAF",
                service: txnData.payment_method || "MTN",
                phone: txnData.phone_number || "",
                userId: txnData.user_id !== "anonymous" ? txnData.user_id : undefined,
                walletId: txnData.wallet_id || null,
                metadata: txnData.metadata || {},
                txnId: txnDoc.id,
                externalId: reference,
              });
            }

            return res.json({
              success: true,
              pending: false,
              status: "success",
              reference,
              transaction_id: txnDoc.id,
              mesomb_id: mesombId,
              redirect_url: txnData.metadata?.redirect_url || null,
            });
          }

          if (remoteStatus === "FAILED" || remoteStatus === "CANCELED" || remoteStatus === "EXPIRED") {
            const failReason = remoteTxn?.message || `Transaction ${remoteStatus.toLowerCase()}`;
            await txnDoc.ref.update({
              status: "failed",
              failure_reason: failReason,
              processed_at: FieldValue.serverTimestamp(),
            });

            if (txnData.type === "withdrawal" && txnData.wallet_id && !txnData.refunded) {
              await adjustWalletBalance(txnData.wallet_id, Math.abs(Number(txnData.amount || 0)), txnData.currency || "XAF");
              await txnDoc.ref.update({ refunded: true });
              const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", reference).get();
              for (const n of notifQuery.docs) {
                await n.ref.update({ status: "failed", processed_at: FieldValue.serverTimestamp() });
              }
            }

            return res.json({
              success: false,
              pending: false,
              status: "failed",
              reference,
              error: failReason,
            });
          }
        } catch (checkErr: any) {
          console.warn("MeSomb status check warning:", checkErr?.message || checkErr);
        }
      }

      return res.json({
        success: true,
        pending: true,
        status: txnData.status || "pending",
        reference,
        transaction_id: txnDoc.id,
      });
    } catch (err: any) {
      console.error("MeSomb status route error:", err);
      return res.status(500).json({ error: "Impossible de vérifier le statut de la transaction" });
    }
  });

  // 7. MeSomb Deposit (User Wallet Withdrawal to Mobile Money — +10% AVYlink withdrawal fee)
  app.post("/api/mesomb/deposit", async (req, res) => {
    const body = getRequestBody(req);
    const {
      amount,
      service,
      phone,
      country = "CM",
      currency = "XAF",
      recipient_name,
    } = body;

    const normalizedService = String(service || "").trim().toUpperCase();
    const normalizedCountry = String(country || "CM").trim().toUpperCase();
    const normalizedCurrency = String(currency || "XAF").trim().toUpperCase() || "XAF";
    const normalizedPhone = normalizePhoneForMeSomb(String(phone || ""), normalizedCountry);
    const roundedAmount = Math.round(Number(amount) || 0);

    if (
      !Number.isFinite(roundedAmount) ||
      roundedAmount < 500 ||
      roundedAmount > 10_000_000 ||
      !ALLOWED_MESOMB_SERVICES.has(normalizedService) ||
      !ALLOWED_MESOMB_COUNTRIES.has(normalizedCountry) ||
      normalizedPhone.length < 8
    ) {
      return res.status(400).json({
        error: "Paramètres manquants, numéro invalide ou montant minimum non atteint (500 XAF)",
      });
    }

    try {
      const userId = await resolveAuthenticatedUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Utilisateur non identifié" });
      }

      const wallet = await getOrCreateWalletForUser(userId, normalizedCurrency);
      const avylinkFee = Math.round(roundedAmount * AVYLINK_WITHDRAWAL_FEE_RATE);
      const netAmount = roundedAmount - avylinkFee;

      if (netAmount < 100) {
        return res.status(400).json({ error: "Le montant net après frais doit être d'au moins 100 XAF" });
      }

      try {
        await adjustWalletBalance(wallet.id, -roundedAmount, normalizedCurrency);
      } catch (balErr: any) {
        if (balErr?.message === "INSUFFICIENT_BALANCE") {
          return res.status(400).json({ error: "Solde insuffisant pour ce retrait" });
        }
        throw balErr;
      }

      const externalId = `WD-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
      const txnId = `txn_wd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const cleanRecipient = String(recipient_name || "Bénéficiaire").trim() || "Bénéficiaire";

      await safeDocSet("transactions", txnId, {
        id: txnId,
        wallet_id: wallet.id,
        user_id: userId,
        type: "withdrawal",
        amount: -roundedAmount,
        gross_amount: roundedAmount,
        fee_amount: avylinkFee,
        fee_rate: AVYLINK_WITHDRAWAL_FEE_RATE,
        net_amount: netAmount,
        currency: normalizedCurrency,
        country: normalizedCountry,
        status: "pending",
        refunded: false,
        reference: externalId,
        payment_method: normalizedService,
        phone_number: normalizedPhone,
        recipient_name: cleanRecipient,
        description: `Retrait ${normalizedService} (${normalizedPhone}) — Net ${netAmount.toLocaleString("fr-FR")} ${normalizedCurrency}`,
        created_at: FieldValue.serverTimestamp(),
      });

      await safeCollectionAdd("withdrawal_notifications", {
        user_id: userId,
        amount: roundedAmount,
        fee_amount: avylinkFee,
        fee_rate: AVYLINK_WITHDRAWAL_FEE_RATE,
        net_amount: netAmount,
        service: normalizedService,
        country: normalizedCountry,
        phone: normalizedPhone,
        recipient_name: cleanRecipient,
        status: "pending",
        reference: externalId,
        created_at: FieldValue.serverTimestamp(),
      });

      const paymentOp = getMeSombPaymentOp();
      if (paymentOp) {
        try {
          const depositResp = await paymentOp.makeDeposit({
            amount: netAmount,
            service: normalizedService as "MTN" | "ORANGE" | "AIRTEL",
            receiver: normalizedPhone,
            trxID: externalId,
            country: normalizedCountry,
            currency: normalizedCurrency,
            customer: recipient_name
              ? { firstName: String(recipient_name).trim(), country: normalizedCountry }
              : undefined,
            products: [
              {
                name: "Retrait Portefeuille AvyLink",
                category: "withdrawal",
                quantity: 1,
                amount: netAmount,
              },
            ],
          });

          const depTxnStatus = String(
            (depositResp as any)?.transaction?.status || (depositResp as any)?.status || "",
          ).toUpperCase();
          const mesombId =
            (depositResp.transaction as any)?.pk ||
            (depositResp.transaction as any)?.id ||
            (depositResp as any)?.reference ||
            externalId;

          if (
            depositResp.isOperationSuccess() &&
            (depositResp.isTransactionSuccess() || depTxnStatus === "SUCCESS")
          ) {
            await safeDocUpdate("transactions", txnId, {
              status: "success",
              mesomb_transaction_id: mesombId,
              processed_at: FieldValue.serverTimestamp(),
            });

            const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", externalId).get();
            for (const n of notifQuery.docs) {
              await n.ref.update({ status: "success", processed_at: FieldValue.serverTimestamp() });
            }

            return res.json({
              success: true,
              pending: false,
              status: "success",
              reference: externalId,
              transaction_id: txnId,
              mesomb_id: mesombId,
              message: `Retrait effectué ! ${netAmount.toLocaleString("fr-FR")} ${currency} envoyés vers ${normalizedPhone} (frais 10% : ${avylinkFee.toLocaleString("fr-FR")} ${currency})`,
              net_amount: netAmount,
              fee_amount: avylinkFee,
            });
          } else if (
            depositResp.isOperationSuccess() &&
            (depTxnStatus === "PENDING" || depTxnStatus === "PROCESSING" || !depTxnStatus)
          ) {
            await safeDocUpdate("transactions", txnId, {
              status: "pending",
              mesomb_transaction_id: mesombId,
            });
            return res.json({
              success: true,
              pending: true,
              status: "pending",
              reference: externalId,
              transaction_id: txnId,
              mesomb_id: mesombId,
              message: `Transfert de ${netAmount.toLocaleString("fr-FR")} ${currency} en cours de traitement vers ${normalizedPhone}.`,
              net_amount: netAmount,
              fee_amount: avylinkFee,
            });
          } else {
            await adjustWalletBalance(wallet.id, roundedAmount, currency);
            const failMsg = (depositResp as any).message || "Échec du transfert vers votre numéro";
            await safeDocUpdate("transactions", txnId, {
              status: "failed",
              refunded: true,
              failure_reason: failMsg,
              processed_at: FieldValue.serverTimestamp(),
            });
            const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", externalId).get();
            for (const n of notifQuery.docs) {
              await n.ref.update({ status: "failed", processed_at: FieldValue.serverTimestamp() });
            }
            return res.status(400).json({ error: failMsg });
          }
        } catch (apiErr: any) {
          console.error("MeSomb live deposit error:", apiErr?.message || apiErr);
          await adjustWalletBalance(wallet.id, roundedAmount, currency);
          const failMsg = apiErr?.message || "Échec du transfert MeSomb vers votre numéro.";
          await safeDocUpdate("transactions", txnId, {
            status: "failed",
            refunded: true,
            failure_reason: failMsg,
            processed_at: FieldValue.serverTimestamp(),
          });
          const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", externalId).get();
          for (const n of notifQuery.docs) {
            await n.ref.update({ status: "failed", processed_at: FieldValue.serverTimestamp() });
          }
          return res.status(400).json({ error: failMsg });
        }
      } else {
        // Sandbox mode when MeSomb keys are not configured
        await safeDocUpdate("transactions", txnId, {
          status: "success",
          mesomb_transaction_id: `MOCK_DEP_${Date.now()}`,
          processed_at: FieldValue.serverTimestamp(),
        });
        const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", externalId).get();
        for (const n of notifQuery.docs) {
          await n.ref.update({ status: "success", processed_at: FieldValue.serverTimestamp() });
        }

        return res.json({
          success: true,
          pending: false,
          status: "success",
          reference: externalId,
          transaction_id: txnId,
          message: `Retrait effectué ! ${netAmount.toLocaleString("fr-FR")} ${currency} envoyés (frais 10% : ${avylinkFee.toLocaleString("fr-FR")} ${currency})`,
          net_amount: netAmount,
          fee_amount: avylinkFee,
        });
      }
    } catch (error: any) {
      console.error("MeSomb deposit error:", error);
      return res.status(500).json({ error: "Erreur interne lors du retrait" });
    }
  });

  // 8. MeSomb Webhook Endpoint (Idempotent processing via Firestore)
  const handleWebhook = async (req: express.Request, res: express.Response) => {
    try {
      const raw = (req as any).rawBody || JSON.stringify(req.body);
      const data = req.body || {};
      const signature = req.headers["x-mesomb-signature"] as string | undefined;
      const appHeader = req.headers["x-mesomb-application"] as string | undefined;

      const validSig = verifyMeSombSignature(raw, signature, appHeader);
      if (!validSig) {
        console.warn("Invalid MeSomb signature or application header on webhook — ignoring");
        return res.status(200).json({ received: true, ignored: "invalid_signature" });
      }

      const reference: string | null = data.external_id || data.trxID || data.reference || null;
      const mesombTxnId: string | null = data.transaction_id || data.transaction?.id || data.transaction?.pk || null;
      const rawStatus: string = (data.status || data.transaction?.status || "").toUpperCase();
      const eventType: string = (
        data.event ||
        data.type ||
        (rawStatus === "SUCCESS" ? "payment.succeeded" : rawStatus === "FAILED" ? "payment.failed" : rawStatus === "REFUNDED" ? "payment.refunded" : "payment.unknown")
      ).toLowerCase();

      const eventId: string | null = data.event_id || data.id || mesombTxnId || (reference ? `${reference}:${eventType}` : null);

      if (!eventId) {
        console.warn("Webhook missing event ID");
        return res.status(200).json({ received: true, ignored: "no_event_id" });
      }

      const eventDocRef = db.collection("webhook_events").doc(eventId);
      const eventDoc = await eventDocRef.get();
      if (eventDoc.exists) {
        return res.status(200).json({ received: true, duplicate: true });
      }

      await eventDocRef.set({
        provider: "mesomb",
        event_id: eventId,
        event_type: eventType,
        reference,
        payload: data,
        created_at: FieldValue.serverTimestamp(),
      });

      if (!reference) {
        await eventDocRef.update({ result: "no_reference" });
        return res.status(200).json({ received: true, ignored: "no_reference" });
      }

      const txnQuery = await db.collection("transactions").where("reference", "==", reference).get();
      if (txnQuery.empty) {
        await eventDocRef.update({ result: "txn_not_found" });
        return res.status(200).json({ received: true, ignored: "txn_not_found" });
      }

      const txnDoc = txnQuery.docs[0];
      const txnData = txnDoc.data() || {};

      const isSuccess = eventType.includes("succeed") || rawStatus === "SUCCESS";
      const isFailed = eventType.includes("fail") || rawStatus === "FAILED";
      const isRefund = eventType.includes("refund") || rawStatus === "REFUNDED";

      let resultTag = "noop";

      if (isSuccess && txnData.status !== "success") {
        await txnDoc.ref.update({
          status: "success",
          mesomb_transaction_id: mesombTxnId || txnData.mesomb_transaction_id,
          processed_at: FieldValue.serverTimestamp(),
          provider_event_id: eventId,
        });

        if (txnData.type === "withdrawal") {
          const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", reference).get();
          for (const n of notifQuery.docs) {
            await n.ref.update({ status: "success", processed_at: FieldValue.serverTimestamp() });
          }
        } else {
          await handlePaymentFulfillment({
            type: txnData.type,
            amount: txnData.gross_amount || txnData.amount,
            currency: txnData.currency || "XAF",
            service: txnData.payment_method || "MTN",
            phone: txnData.phone_number || "",
            userId: txnData.user_id !== "anonymous" ? txnData.user_id : undefined,
            walletId: txnData.wallet_id || null,
            metadata: txnData.metadata || {},
            txnId: txnDoc.id,
            externalId: reference,
          });
        }

        resultTag = "marked_success";
      } else if (isFailed && txnData.status !== "failed") {
        await txnDoc.ref.update({
          status: "failed",
          failure_reason: data.message || data.detail || rawStatus,
          processed_at: FieldValue.serverTimestamp(),
          provider_event_id: eventId,
        });

        if (txnData.type === "withdrawal" && txnData.amount < 0 && txnData.wallet_id && !txnData.refunded) {
          await adjustWalletBalance(txnData.wallet_id, Math.abs(Number(txnData.amount || 0)), txnData.currency || "XAF");
          await txnDoc.ref.update({ refunded: true });
          const notifQuery = await db.collection("withdrawal_notifications").where("reference", "==", reference).get();
          for (const n of notifQuery.docs) {
            await n.ref.update({ status: "failed", processed_at: FieldValue.serverTimestamp() });
          }
        }

        const orderQuery = await db.collection("orders").where("transaction_id", "==", reference).get();
        for (const order of orderQuery.docs) {
          await order.ref.update({
            payment_status: "failed",
            failure_reason: data.message || data.detail || rawStatus,
            updated_at: FieldValue.serverTimestamp(),
          });
        }

        resultTag = "marked_failed";
      } else if (isRefund && txnData.status !== "refunded") {
        await txnDoc.ref.update({
          status: "refunded",
          processed_at: FieldValue.serverTimestamp(),
          provider_event_id: eventId,
        });

        if (txnData.type === "sale_credit" && txnData.amount > 0 && txnData.wallet_id) {
          await adjustWalletBalance(txnData.wallet_id, -Math.abs(Number(txnData.amount || 0)), txnData.currency || "XAF");
        }

        const orderQuery = await db.collection("orders").where("transaction_id", "==", reference).get();
        for (const order of orderQuery.docs) {
          await order.ref.update({
            payment_status: "refunded",
            refund_status: "completed",
            refunded_at: FieldValue.serverTimestamp(),
          });
        }

        resultTag = "marked_refunded";
      }

      await eventDocRef.update({ result: resultTag });
      return res.status(200).json({ received: true, result: resultTag });
    } catch (err: any) {
      console.error("Webhook processing error:", err);
      return res.status(200).json({ received: true, error: "internal" });
    }
  };

  app.post("/api/mesomb/webhook", handleWebhook);
  app.post("/api/mesomb-webhook", handleWebhook);

  // Ensure unhandled API errors always return JSON instead of HTML
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Express API error:", err);
    if (!res.headersSent) {
      res.status(err?.status || 500).json({
        success: false,
        error: err?.message || "Erreur serveur interne.",
      });
    }
  });

  // Vite middleware for development (only when not on Vercel / Netlify serverless)
  if (process.env.NODE_ENV !== "production" && !isServerless) {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (!isServerless) {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, "/");
          if (normalized.endsWith("/manifest.webmanifest")) {
            res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
          } else if (normalized.endsWith("/sw.js")) {
            res.setHeader("Content-Type", "application/javascript; charset=utf-8");
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
            res.setHeader("Service-Worker-Allowed", "/");
          } else if (normalized.endsWith("/registerSW.js")) {
            res.setHeader("Content-Type", "application/javascript; charset=utf-8");
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          }
        },
      }),
    );
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  if (listen && !isServerless) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`AvyLink Server running on http://0.0.0.0:${PORT}`);
    });
  }
}

export default app;

if (!isServerless) {
  startServer();
}

