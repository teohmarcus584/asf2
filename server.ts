import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeWASocket,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import { createServer as createViteServer } from 'vite';

interface WhatsAppRecipient {
  phone: string;
  apikey: string;
}

interface WhatsAppSendResult {
  maskedPhone: string;
  ok: boolean;
  detail: string;
  channel: 'whatsapp-link' | 'callmebot';
}

interface PersistedWhatsAppConfig {
  recipients: WhatsAppRecipient[];
  directPhones: string[];
  updatedAt?: string;
}

const PORT = Number(process.env.PORT || 3000);
const RUNTIME_WHATSAPP_FILE = path.resolve(process.cwd(), '.whatsapp-alerts.json');
const WA_AUTH_DIR = path.resolve(process.cwd(), '.wa-auth');

const silentLogger = {
  level: 'silent',
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
  fatal() {},
  child() {
    return silentLogger;
  },
};

function normalizePhone(raw: unknown): string {
  return String(raw ?? '').replace(/[^\d]/g, '').trim();
}

function sanitizeApiKey(raw: unknown): string {
  return String(raw ?? '').trim();
}

function isValidRecipient(item: WhatsAppRecipient): boolean {
  return (
    /^\d{7,16}$/.test(item.phone) &&
    /^[A-Za-z0-9_-]{3,64}$/.test(item.apikey)
  );
}

function parseWhatsAppAccountsText(raw: unknown): WhatsAppRecipient[] {
  const text = String(raw ?? '');
  const lines = text.split(/\r?\n|;/).map((l) => l.trim()).filter(Boolean);
  const deduped = new Map<string, WhatsAppRecipient>();
  for (const line of lines) {
    const [rawPhone, rawKey] = line.split(',');
    const candidate: WhatsAppRecipient = {
      phone: normalizePhone(rawPhone),
      apikey: sanitizeApiKey(rawKey),
    };
    if (isValidRecipient(candidate)) {
      deduped.set(candidate.phone, candidate);
    }
  }
  return Array.from(deduped.values());
}

function parseDirectPhones(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : String(raw ?? '').split(/[\r\n,;]+/);
  const deduped = new Set<string>();
  for (const item of list) {
    const digits = normalizePhone(item);
    if (/^\d{7,16}$/.test(digits)) {
      deduped.add(digits);
    }
  }
  return Array.from(deduped);
}

function normalizeRecipientsArray(raw: unknown): WhatsAppRecipient[] {
  if (!Array.isArray(raw)) return [];
  const deduped = new Map<string, WhatsAppRecipient>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const candidate: WhatsAppRecipient = {
      phone: normalizePhone(rec.phone),
      apikey: sanitizeApiKey(rec.apikey),
    };
    if (isValidRecipient(candidate)) {
      deduped.set(candidate.phone, candidate);
    }
  }
  return Array.from(deduped.values());
}

function maskPhone(phone: string): string {
  if (!phone) return '****';
  if (phone.length <= 4) return '****';
  return `${phone.slice(0, 2)}${'*'.repeat(Math.max(2, phone.length - 6))}${phone.slice(-4)}`;
}

let cachedConfig: PersistedWhatsAppConfig | null = null;

function loadServerConfig(): PersistedWhatsAppConfig {
  if (cachedConfig !== null) return cachedConfig;

  try {
    if (fs.existsSync(RUNTIME_WHATSAPP_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_WHATSAPP_FILE, 'utf8'));
      cachedConfig = {
        recipients: normalizeRecipientsArray(parsed?.recipients),
        directPhones: parseDirectPhones(parsed?.directPhones || []),
        updatedAt: parsed?.updatedAt,
      };
      return cachedConfig;
    }
  } catch (err) {
    console.warn('Failed reading .whatsapp-alerts.json:', err);
  }

  cachedConfig = {
    recipients: parseWhatsAppAccountsText(process.env.WHATSAPP_ALERTS || ''),
    directPhones: parseDirectPhones(process.env.WHATSAPP_DIRECT_PHONES || ''),
  };
  return cachedConfig;
}

function saveServerConfig(partial: Partial<PersistedWhatsAppConfig>): PersistedWhatsAppConfig {
  const current = loadServerConfig();
  const next: PersistedWhatsAppConfig = {
    recipients: partial.recipients !== undefined ? partial.recipients : current.recipients,
    directPhones: partial.directPhones !== undefined ? partial.directPhones : current.directPhones,
    updatedAt: new Date().toISOString(),
  };
  cachedConfig = next;
  try {
    fs.writeFileSync(RUNTIME_WHATSAPP_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist .whatsapp-alerts.json:', err);
  }
  return next;
}

// ==================== DIRECT WHATSAPP LINK (BAILEYS QR) ====================

type WaState = 'disconnected' | 'connecting' | 'qr' | 'connected';

let waSocket: ReturnType<typeof makeWASocket> | null = null;
let waState: WaState = 'disconnected';
let waQrDataUrl: string | null = null;
let waConnectedPhone: string | null = null;
let waLastError: string | null = null;
let waConnectLock: Promise<void> | null = null;
let waReconnectTimer: ReturnType<typeof setTimeout> | null = null;
let waManualDisconnect = false;

function hasSavedWaCreds(): boolean {
  try {
    return fs.existsSync(path.join(WA_AUTH_DIR, 'creds.json'));
  } catch {
    return false;
  }
}

function clearSavedWaCreds(): void {
  try {
    fs.rmSync(WA_AUTH_DIR, { recursive: true, force: true });
  } catch (err) {
    console.warn('Could not clear .wa-auth:', err);
  }
}

function extractPhoneFromJid(jid: string | undefined | null): string | null {
  if (!jid) return null;
  const raw = String(jid).split('@')[0].split(':')[0];
  const digits = normalizePhone(raw);
  return /^\d{7,16}$/.test(digits) ? digits : null;
}

async function startWhatsAppSocket(forceFreshQr = false): Promise<void> {
  if (waConnectLock) return waConnectLock;

  waConnectLock = (async () => {
    try {
      if (waReconnectTimer) {
        clearTimeout(waReconnectTimer);
        waReconnectTimer = null;
      }
      waManualDisconnect = false;
      waLastError = null;

      if (forceFreshQr && waState !== 'connected') {
        try {
          waSocket?.end(undefined);
        } catch {}
        waSocket = null;
        clearSavedWaCreds();
      }

      if (waSocket && (waState === 'connected' || waState === 'qr')) {
        return;
      }

      fs.mkdirSync(WA_AUTH_DIR, { recursive: true });
      waState = 'connecting';
      waQrDataUrl = null;

      const { state, saveCreds } = await useMultiFileAuthState(WA_AUTH_DIR);
      let version: [number, number, number] | undefined;
      try {
        const fetched = await fetchLatestBaileysVersion();
        version = fetched.version;
      } catch {
        version = undefined;
      }

      const sock = makeWASocket({
        auth: state,
        ...(version ? { version } : {}),
        browser: Browsers.macOS('Desktop'),
        logger: silentLogger as never,
        printQRInTerminal: false,
        markOnlineOnConnect: false,
        syncFullHistory: false,
      });

      waSocket = sock;
      sock.ev.on('creds.update', saveCreds);

      sock.ev.on('connection.update', async (update) => {
        if (waSocket !== sock) return;
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          try {
            waQrDataUrl = await QRCode.toDataURL(qr, { width: 260, margin: 2 });
            waState = 'qr';
            waLastError = null;
          } catch (qrErr) {
            waLastError = qrErr instanceof Error ? qrErr.message : 'QR generation failed';
          }
        }

        if (connection === 'open') {
          waState = 'connected';
          waQrDataUrl = null;
          waLastError = null;
          waConnectedPhone = extractPhoneFromJid(sock.user?.id);
        } else if (connection === 'close') {
          const errObj = lastDisconnect?.error as { output?: { statusCode?: number }; message?: string } | undefined;
          const statusCode = errObj?.output?.statusCode;
          const loggedOut = statusCode === DisconnectReason.loggedOut || statusCode === 401;

          waSocket = null;
          if (loggedOut) {
            clearSavedWaCreds();
            waState = 'disconnected';
            waConnectedPhone = null;
            waQrDataUrl = null;
            waLastError = waManualDisconnect ? null : 'WhatsApp session logged out. Scan QR again to reconnect.';
            return;
          }

          if (waManualDisconnect) {
            waState = 'disconnected';
            waQrDataUrl = null;
            return;
          }

          // Reconnect automatically only if already authenticated before; otherwise let user trigger Scan QR
          if (hasSavedWaCreds()) {
            waState = 'connecting';
            waLastError = errObj?.message || null;
            waReconnectTimer = setTimeout(() => {
              startWhatsAppSocket(false).catch(() => {});
            }, 2500);
          } else {
            waState = 'disconnected';
            waQrDataUrl = null;
            waLastError = 'QR code expired. Click "Connect WhatsApp (QR)" to generate a new one.';
          }
        }
      });
    } catch (err) {
      waState = 'disconnected';
      waQrDataUrl = null;
      waLastError = err instanceof Error ? err.message : 'Failed to start WhatsApp link';
    } finally {
      waConnectLock = null;
    }
  })();

  return waConnectLock;
}

async function disconnectWhatsAppSocket(): Promise<void> {
  waManualDisconnect = true;
  if (waReconnectTimer) {
    clearTimeout(waReconnectTimer);
    waReconnectTimer = null;
  }
  const active = waSocket;
  waSocket = null;
  waState = 'disconnected';
  waQrDataUrl = null;
  waConnectedPhone = null;
  waLastError = null;

  if (active) {
    try {
      await active.logout();
    } catch {
      try {
        active.end(undefined);
      } catch {}
    }
  }
  clearSavedWaCreds();
}

async function sendViaDirectLink(phones: string[], message: string): Promise<WhatsAppSendResult[]> {
  if (!waSocket || waState !== 'connected') {
    return [];
  }

  const targets = phones.length > 0
    ? phones
    : (waConnectedPhone ? [waConnectedPhone] : []);

  const results: WhatsAppSendResult[] = [];
  for (const rawTarget of targets) {
    const cleanTarget = String(rawTarget || '').trim();
    if (!cleanTarget) continue;
    const maskedPhone = maskPhone(cleanTarget);
    try {
      let jid = cleanTarget;
      if (cleanTarget.includes('@')) {
        jid = cleanTarget;
      } else {
        const digits = normalizePhone(cleanTarget);
        jid = `${digits}@s.whatsapp.net`;
      }
      await waSocket.sendMessage(jid, { text: message });
      results.push({
        maskedPhone,
        ok: true,
        detail: 'Delivered via linked WhatsApp',
        channel: 'whatsapp-link',
      });
    } catch (err) {
      results.push({
        maskedPhone,
        ok: false,
        detail: err instanceof Error ? err.message : 'Send failed',
        channel: 'whatsapp-link',
      });
    }
  }
  return results;
}

// ==================== CALLMEBOT FALLBACK ====================

async function sendViaCallMeBot(recipient: WhatsAppRecipient, message: string): Promise<WhatsAppSendResult> {
  const maskedPhone = maskPhone(recipient.phone);
  try {
    const params = new URLSearchParams({
      phone: recipient.phone,
      text: message,
      apikey: recipient.apikey,
    });
    const url = `https://api.callmebot.com/whatsapp.php?${params.toString()}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const bodyText = await response.text();
    const lower = bodyText.toLowerCase();
    const isApiError =
      !response.ok ||
      lower.includes('apikey is invalid') ||
      lower.includes('error:') ||
      lower.includes('you are not registered') ||
      lower.includes('exceeded');

    if (isApiError) {
      const cleanSnippet = bodyText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
      return {
        maskedPhone,
        ok: false,
        detail: cleanSnippet || `HTTP ${response.status}`,
        channel: 'callmebot',
      };
    }

    return {
      maskedPhone,
      ok: true,
      detail: 'Message queued via CallMeBot',
      channel: 'callmebot',
    };
  } catch (err) {
    return {
      maskedPhone,
      ok: false,
      detail: err instanceof Error ? err.message : 'Request failed',
      channel: 'callmebot',
    };
  }
}

function buildStatusPayload() {
  const cfg = loadServerConfig();
  return {
    ok: true,
    configured: waState === 'connected' || cfg.recipients.length > 0,
    count: (waState === 'connected' ? Math.max(1, cfg.directPhones.length) : 0) + cfg.recipients.length,
    direct: {
      state: waState,
      connected: waState === 'connected',
      qrDataUrl: waQrDataUrl,
      connectedPhone: waConnectedPhone,
      maskedConnectedPhone: waConnectedPhone ? maskPhone(waConnectedPhone) : null,
      directPhones: cfg.directPhones,
      maskedDirectPhones: cfg.directPhones.map(maskPhone),
      lastError: waLastError,
    },
    callmebot: {
      configured: cfg.recipients.length > 0,
      count: cfg.recipients.length,
      masked: cfg.recipients.map((r) => maskPhone(r.phone)),
    },
  };
}

async function waitForQrOrOpen(timeoutMs = 7000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (waState === 'qr' || waState === 'connected' || (waState === 'disconnected' && waLastError)) {
      return;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Auto-resume prior linked WhatsApp session if credentials exist on disk
  if (hasSavedWaCreds()) {
    startWhatsAppSocket(false).catch(() => {});
  }

  app.get('/api/whatsapp/status', (_req, res) => {
    res.json(buildStatusPayload());
  });

  app.post('/api/whatsapp/connect', async (req, res) => {
    const forceFresh = Boolean(req.body?.fresh);
    await startWhatsAppSocket(forceFresh);
    await waitForQrOrOpen(7500);
    res.json(buildStatusPayload());
  });

  app.post('/api/whatsapp/disconnect', async (_req, res) => {
    await disconnectWhatsAppSocket();
    res.json(buildStatusPayload());
  });

  app.post('/api/whatsapp/config', (req, res) => {
    const updates: Partial<PersistedWhatsAppConfig> = {};

    if (req.body?.accountsText !== undefined || req.body?.accounts !== undefined) {
      const rawText = typeof req.body?.accountsText === 'string' ? req.body.accountsText : '';
      const recipients = rawText
        ? parseWhatsAppAccountsText(rawText)
        : normalizeRecipientsArray(req.body?.accounts);
      const nonEmpty = rawText.trim().length > 0 || (Array.isArray(req.body?.accounts) && req.body.accounts.length > 0);
      if (nonEmpty && recipients.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'Invalid CallMeBot format. Use phone,apikey per line (e.g. 60123456789,1234567).',
        });
        return;
      }
      updates.recipients = recipients;
    }

    if (req.body?.directPhones !== undefined) {
      const rawDirect = req.body.directPhones;
      const directPhones = parseDirectPhones(rawDirect);
      const nonEmptyDirect = Array.isArray(rawDirect)
        ? rawDirect.some((v) => String(v || '').trim())
        : String(rawDirect || '').trim().length > 0;
      if (nonEmptyDirect && directPhones.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'Enter valid phone number(s) with country code (e.g. 60123456789).',
        });
        return;
      }
      updates.directPhones = directPhones;
    }

    saveServerConfig(updates);
    res.json(buildStatusPayload());
  });

  app.post('/api/whatsapp/send', async (req, res) => {
    const rawMessage = String(req.body?.message ?? '').trim();
    if (!rawMessage) {
      res.status(400).json({ ok: false, error: 'Message text is required.' });
      return;
    }
    const safeMessage = rawMessage.slice(0, 1500);
    const cfg = loadServerConfig();

    const directPhones = req.body?.directPhones !== undefined
      ? parseDirectPhones(req.body.directPhones)
      : cfg.directPhones;

    const requestRecipients = typeof req.body?.accountsText === 'string'
      ? parseWhatsAppAccountsText(req.body.accountsText)
      : normalizeRecipientsArray(req.body?.accounts);
    const callmebotRecipients = requestRecipients.length > 0 ? requestRecipients : cfg.recipients;

    const results: WhatsAppSendResult[] = [];

    if (waState === 'connected' && waSocket) {
      const directRes = await sendViaDirectLink(directPhones, safeMessage);
      results.push(...directRes);
    }

    if (callmebotRecipients.length > 0) {
      const cmbRes = await Promise.all(callmebotRecipients.map((r) => sendViaCallMeBot(r, safeMessage)));
      results.push(...cmbRes);
    }

    if (results.length === 0) {
      res.json({
        ok: false,
        skipped: true,
        sentCount: 0,
        results: [],
        error: 'Connect WhatsApp via QR code (or save a CallMeBot key) first.',
      });
      return;
    }

    const sentCount = results.filter((r) => r.ok).length;
    res.json({
      ok: sentCount > 0,
      sentCount,
      results,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res, next) => {
      if (_req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
