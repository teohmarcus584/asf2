// Supabase Edge Function: whatsapp-alert
// Sends WhatsApp messages (personal or group chat) via GREEN-API Free Developer Plan.
// Works from standalone HTML (file://), GitHub Pages, mobile browsers, and any POS device.
//
// Required Supabase Secrets (Dashboard -> Edge Functions -> Secrets):
//   GREEN_API_INSTANCE_ID  = your GREEN-API idInstance (e.g. 7103123456)
//   GREEN_API_TOKEN        = your GREEN-API apiTokenInstance
// Optional Secrets:
//   GREEN_API_URL          = apiUrl from GREEN-API console (default: https://api.green-api.com)
//   GREEN_API_CHAT_ID      = default group or phone chatId (e.g. 120363XXXXXXXXX@g.us)

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function normalizeChatId(raw: string): string | null {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return null;
  if (/^\d{10,24}@g\.us$/i.test(cleaned) || /^\d+-\d+@g\.us$/i.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  if (/^\d{7,16}@c\.us$/i.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  const digits = cleaned.replace(/[^\d]/g, '');
  if (/^\d{7,16}$/.test(digits)) {
    return `${digits}@c.us`;
  }
  return null;
}

function parseChatIds(raw: string): string[] {
  const parts = String(raw || '')
    .split(/[\r\n,;]+/)
    .map((s) => normalizeChatId(s))
    .filter((s): s is string => Boolean(s));
  return Array.from(new Set(parts)).slice(0, 3);
}

function maskChatId(chatId: string): string {
  if (chatId.endsWith('@g.us')) {
    const id = chatId.replace(/@g\.us$/i, '');
    return id.length > 8 ? `Group …${id.slice(-6)}` : 'WhatsApp Group';
  }
  const digits = chatId.replace(/@c\.us$/i, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 2)}${'*'.repeat(Math.max(2, digits.length - 6))}${digits.slice(-4)}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed. Use POST.' }, 405);
  }

  const instanceId = (Deno.env.get('GREEN_API_INSTANCE_ID') || '').trim();
  const token = (Deno.env.get('GREEN_API_TOKEN') || '').trim();
  const apiUrl = (Deno.env.get('GREEN_API_URL') || 'https://api.green-api.com')
    .trim()
    .replace(/\/+$/, '');
  const defaultChatIdRaw = (Deno.env.get('GREEN_API_CHAT_ID') || '').trim();

  if (!instanceId || !token) {
    return jsonResponse(
      {
        ok: false,
        configured: false,
        error:
          'GREEN_API_INSTANCE_ID or GREEN_API_TOKEN is missing in Supabase Edge Function Secrets.',
      },
      200,
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const action = String(body.action || 'send').trim().toLowerCase();

  try {
    if (action === 'status') {
      const stateRes = await fetch(
        `${apiUrl}/waInstance${instanceId}/getStateInstance/${token}`,
        { method: 'GET' },
      );
      const stateData = (await stateRes.json().catch(() => ({}))) as Record<string, unknown>;
      const stateInstance = String(stateData.stateInstance || 'unknown');
      return jsonResponse({
        ok: stateRes.ok && stateInstance === 'authorized',
        configured: true,
        stateInstance,
        hasDefaultChatId: parseChatIds(defaultChatIdRaw).length > 0,
        maskedDefaultChatIds: parseChatIds(defaultChatIdRaw).map(maskChatId),
        detail:
          stateInstance === 'authorized'
            ? 'GREEN-API WhatsApp instance is authorized and ready.'
            : `GREEN-API state: ${stateInstance}`,
      });
    }

    if (action === 'list_groups') {
      const chatsRes = await fetch(
        `${apiUrl}/waInstance${instanceId}/getChats/${token}`,
        { method: 'GET' },
      );
      let rows: Array<Record<string, unknown>> = [];
      if (chatsRes.ok) {
        const parsed = await chatsRes.json().catch(() => []);
        if (Array.isArray(parsed)) rows = parsed;
      }

      if (rows.length === 0) {
        const contactsRes = await fetch(
          `${apiUrl}/waInstance${instanceId}/getContacts/${token}`,
          { method: 'GET' },
        );
        if (contactsRes.ok) {
          const parsed = await contactsRes.json().catch(() => []);
          if (Array.isArray(parsed)) rows = parsed;
        }
      }

      const seen = new Set<string>();
      const groups: Array<{ id: string; name: string }> = [];
      for (const row of rows) {
        const id = String(row?.id || '').trim();
        if (!id.toLowerCase().endsWith('@g.us') || seen.has(id)) continue;
        seen.add(id);
        const name = String(row?.name || row?.contactName || id).trim();
        groups.push({ id, name });
      }

      return jsonResponse({
        ok: true,
        groups,
        detail:
          groups.length > 0
            ? `Found ${groups.length} WhatsApp group(s).`
            : 'No groups found yet. Send one message inside your WhatsApp group and try again.',
      });
    }

    // Default action: send
    const rawMessage = String(body.message || '').trim();
    if (!rawMessage) {
      return jsonResponse({ ok: false, error: 'Message text is required.' }, 400);
    }
    const safeMessage = rawMessage.slice(0, 4000);

    const requestChatIdRaw = String(body.chatId || '').trim();
    const targetChatIds = requestChatIdRaw
      ? parseChatIds(requestChatIdRaw)
      : parseChatIds(defaultChatIdRaw);

    if (targetChatIds.length === 0) {
      return jsonResponse(
        {
          ok: false,
          skipped: true,
          sentCount: 0,
          results: [],
          error:
            'Enter a WhatsApp Group ID (e.g. 120363...@g.us) or phone number, or set GREEN_API_CHAT_ID secret.',
        },
        200,
      );
    }

    const results: Array<{
      maskedPhone: string;
      ok: boolean;
      detail: string;
      channel: 'green-api';
    }> = [];

    for (const chatId of targetChatIds) {
      const maskedPhone = maskChatId(chatId);
      const sendRes = await fetch(
        `${apiUrl}/waInstance${instanceId}/sendMessage/${token}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chatId,
            message: safeMessage,
          }),
        },
      );

      const sendData = (await sendRes.json().catch(() => ({}))) as Record<string, unknown>;
      if (sendRes.ok && sendData.idMessage) {
        results.push({
          maskedPhone,
          ok: true,
          detail: 'Delivered via GREEN-API (cloud)',
          channel: 'green-api',
        });
      } else {
        const errText = String(
          sendData.message || sendData.error || sendData.details || `HTTP ${sendRes.status}`,
        ).slice(0, 160);
        results.push({
          maskedPhone,
          ok: false,
          detail: errText,
          channel: 'green-api',
        });
      }
    }

    const sentCount = results.filter((r) => r.ok).length;
    return jsonResponse({
      ok: sentCount > 0,
      sentCount,
      results,
      ...(sentCount === 0
        ? { error: results[0]?.detail || 'Failed to send via GREEN-API.' }
        : {}),
    });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected Edge Function error.',
      },
      500,
    );
  }
});
