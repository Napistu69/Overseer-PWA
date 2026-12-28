// Sovereign Email + 6-Digit OTP helpers and pluggable mail transport for id.overseer.ae.
// Primary transport: Cloudflare Email Service (env.EMAIL.send).
// Fallback transport: Resend HTTP API (env.RESEND_API_KEY).
// Zero external dependencies.

import { hmacSha256Hex, utf8ToBytes } from './crypto.js';

export const OTP_TTL_MS = 10 * 60 * 1000;          // 10 minutes
export const OTP_RATE_WINDOW_MS = 15 * 60 * 1000;  // 15 minutes
export const OTP_MAX_PER_EMAIL = 3;
export const OTP_MAX_PER_IP = 10;
export const OTP_MAX_ATTEMPTS = 5;

const LOCAL_ALLOWED = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeEmail(raw) {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254) return null;

  const atIdx = email.indexOf('@');
  if (atIdx <= 0 || atIdx !== email.lastIndexOf('@')) return null;

  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  if (local.length > 64 || domain.length < 3 || domain.length > 253) return null;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return null;
  if (!LOCAL_ALLOWED.test(local)) return null;

  const labels = domain.split('.');
  if (labels.length < 2) return null;
  for (const label of labels) {
    if (!DOMAIN_LABEL.test(label)) return null;
  }
  const tld = labels[labels.length - 1];
  if (tld.length < 2) return null;

  return email;
}

export function normalizeOtpCode(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replaceAll(' ', '').replaceAll('-', '');
  if (!/^\d{6}$/.test(trimmed)) return null;
  return trimmed;
}

// Uniform cryptographic 6-digit code using rejection sampling (no modulo bias).
export function generateSixDigitOtp() {
  const limit = Math.floor(0x100000000 / 1_000_000) * 1_000_000;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return String(buf[0] % 1_000_000).padStart(6, '0');
    }
  }
}

function getHmacSecret(env) {
  return env.SESSION_SECRET || 'dev-session-secret-change-in-production';
}

export async function hashOtpCode(env, email, code) {
  return hmacSha256Hex(getHmacSecret(env), `otp:${email}:${code}`);
}

export async function hashClientIp(env, request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  const fwd = request.headers.get('X-Forwarded-For');
  const raw = (cfIp || (fwd ? fwd.split(',')[0] : '') || '').trim();
  if (!raw) return null;
  return hmacSha256Hex(getHmacSecret(env), `ip:${raw}`);
}

export function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const aBytes = utf8ToBytes(a);
  const bBytes = utf8ToBytes(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

export function isEmailSenderConfigured(env) {
  if (typeof env.SEND_EMAIL_HOOK === 'function') return true;
  if (env.EMAIL && typeof env.EMAIL.send === 'function') return true;
  if (typeof env.RESEND_API_KEY === 'string' && env.RESEND_API_KEY.trim().length > 0) return true;
  return false;
}

export function buildOtpEmail({ code, ttlMinutes = 10, purpose = 'login' }) {
  const isLink = purpose === 'link';
  const subject = isLink
    ? `Your Tribe email verification code: ${code}`
    : `Your Tribe sign-in code: ${code}`;

  const actionLine = isLink
    ? 'Use this 6-digit code to link your email address to your Tribe account on id.overseer.ae:'
    : 'Use this 6-digit code to sign in to your Tribe account on id.overseer.ae:';

  const text = [
    'the Tribe · Overseer ID',
    '',
    actionLine,
    '',
    `    ${code}`,
    '',
    `This code expires in ${ttlMinutes} minutes and can only be used once.`,
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#0b0f12;color:#F5F1E6;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;">
  <div style="max-width:460px;margin:0 auto;background:#12191f;border:1px solid #263540;border-radius:14px;padding:28px 24px;">
    <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#66E0FF;margin-bottom:8px;">the Tribe · Overseer ID</div>
    <h1 style="font-size:20px;font-weight:600;margin:0 0 12px;color:#F5F1E6;">${isLink ? 'Verify your email address' : 'Your sign-in code'}</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#9eb0bc;">${actionLine}</p>
    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:0.24em;text-align:center;color:#F5F1E6;background:#0b0f12;border:1px solid #4A7C59;border-radius:10px;padding:16px 12px;margin-bottom:20px;">${code}</div>
    <p style="margin:0;font-size:12px;line-height:1.5;color:#9eb0bc;">Expires in ${ttlMinutes} minutes · Single use. If you did not request this code, you can safely ignore this email.</p>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

export async function sendOtpEmail(env, { to, code, ttlMinutes = 10, purpose = 'login' }) {
  const fromEmail = env.EMAIL_FROM || 'id@overseer.ae';
  const fromName = env.EMAIL_FROM_NAME || 'the Tribe · Overseer ID';
  const { subject, text, html } = buildOtpEmail({ code, ttlMinutes, purpose });

  if (typeof env.SEND_EMAIL_HOOK === 'function') {
    await env.SEND_EMAIL_HOOK({
      to,
      from: { email: fromEmail, name: fromName },
      code,
      subject,
      text,
      html,
      purpose,
    });
    return { ok: true, transport: 'hook' };
  }

  if (env.EMAIL && typeof env.EMAIL.send === 'function') {
    await env.EMAIL.send({
      from: { email: fromEmail, name: fromName },
      to,
      subject,
      text,
      html,
    });
    return { ok: true, transport: 'cloudflare' };
  }

  if (typeof env.RESEND_API_KEY === 'string' && env.RESEND_API_KEY.trim().length > 0) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend API returned HTTP ${res.status}`);
    }
    return { ok: true, transport: 'resend' };
  }

  return { ok: false, error: 'email_sender_not_configured' };
}
