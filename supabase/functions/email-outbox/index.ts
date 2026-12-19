// Envoie les courriels en attente (table email_outbox) avec Resend.
// Appelée par la base (déclencheur sur les commandes + tâche planifiée toutes les 10 minutes).
// Elle ne prend aucun paramètre : l'appeler ne fait qu'envoyer ce qui est déjà en file d'attente.
import { render } from './template.ts';

const URL_DB = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY');
const FROM_ADDR = Deno.env.get('EMAIL_FROM') || 'reservations@billets.bizinsiderht.com';
const ENV_SITE = Deno.env.get('SITE_URL') || '';
const SITE = (ENV_SITE && !ENV_SITE.includes('github.io') ? ENV_SITE : 'https://bizinsiderht.com').replace(/\/$/, '');

async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(URL_DB + '/rest/v1/' + path, {
    ...init,
    headers: { apikey: SERVICE, Authorization: 'Bearer ' + SERVICE, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init.headers || {}) },
  });
  const body = await r.text();
  if (!r.ok) throw new Error('db ' + r.status + ' ' + body.slice(0, 200));
  return body ? JSON.parse(body) : null;
}
const rpc = (fn: string, args: unknown) => db('rpc/' + fn, { method: 'POST', body: JSON.stringify(args) });
const mark = (id: string, patch: Record<string, unknown>) => db('email_outbox?id=eq.' + id, { method: 'PATCH', body: JSON.stringify(patch) });

Deno.serve(async () => {
  if (!RESEND) return new Response(JSON.stringify({ ok: false, error: 'RESEND_API_KEY manquante' }), { status: 503 });
  const rows = await rpc('email_claim', { p_limit: 20 });
  const done: string[] = [];
  for (const row of rows || []) {
    try {
      const p = await rpc('email_payload', { p_order: row.order_id });
      if (p && row.message_id) p.message = await rpc('email_message', { p_id: row.message_id });
      const mail = p && render(row.kind, p, SITE);
      if (!mail) { await mark(row.id, { sent_at: new Date().toISOString(), error: 'rien à envoyer' }); continue; }
      const from = (p.org && p.org.name ? p.org.name.replace(/[<>"]/g, '') + ' ' : '') + '<' + FROM_ADDR + '>';
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json', 'Idempotency-Key': row.id },
        body: JSON.stringify({ from, to: [row.to_email], subject: mail.subject, html: mail.html, text: mail.text,
          reply_to: p.org && p.org.reply_to ? p.org.reply_to : undefined, tags: [{ name: 'kind', value: row.kind }] }),
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('resend ' + r.status + ' ' + JSON.stringify(out).slice(0, 300));
      await mark(row.id, { sent_at: new Date().toISOString(), provider_id: out.id || null, error: null });
      done.push(row.kind);
    } catch (e) {
      await mark(row.id, { error: String((e as Error).message || e).slice(0, 500), claimed_at: null }).catch(() => {});
    }
  }
  return new Response(JSON.stringify({ ok: true, sent: done.length }), { headers: { 'Content-Type': 'application/json' } });
});
