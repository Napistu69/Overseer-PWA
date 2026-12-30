// Sovereign, zero-CDN, Void Center HTML UI for id.overseer.ae (/authorize and /me).
// Palette adheres to Color Doctrine (FND-004 v1.4): obsidian Void Center, stone cream text,
// emerald Observer, teal aurora knowledge accents, and copper gold highlights.

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replaceAll('<', '\u003c')
    .replaceAll('>', '\u003e')
    .replaceAll('&', '\u0026');
}

const BASE_CSS = `
:root {
  --void: #0b0f12;
  --surface: #12191f;
  --surface-2: #18222a;
  --border: #263540;
  --cream: #F5F1E6;
  --muted: #9eb0bc;
  --emerald: #4A7C59;
  --teal: #66E0FF;
  --gold: #B8860B;
  --danger: #d96b52;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background: radial-gradient(circle at 50% 0%, #132129 0%, var(--void) 65%);
  color: var(--cream);
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  line-height: 1.5;
}
.wrap {
  max-width: 480px;
  margin: 0 auto;
  padding: 40px 20px 64px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 28px 24px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
}
.eyebrow {
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--teal);
  margin: 0 0 8px;
}
h1 {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 8px;
  color: var(--cream);
}
h2 {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px;
  color: var(--cream);
}
p.sub {
  margin: 0 0 22px;
  color: var(--muted);
  font-size: 14px;
}
.pill {
  display: inline-block;
  font-size: 12px;
  color: var(--cream);
  background: rgba(74, 124, 89, 0.22);
  border: 1px solid rgba(74, 124, 89, 0.55);
  border-radius: 999px;
  padding: 3px 10px;
  margin-bottom: 18px;
}
label {
  display: block;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 6px;
}
input[type="text"], input[type="email"] {
  width: 100%;
  padding: 11px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--void);
  color: var(--cream);
  font-size: 15px;
  margin-bottom: 14px;
}
input[type="text"]:focus, input[type="email"]:focus {
  outline: none;
  border-color: var(--teal);
}
input.otp-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 22px;
  letter-spacing: 0.25em;
  text-align: center;
}
button {
  width: 100%;
  padding: 12px 16px;
  border-radius: 9px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: opacity 0.15s ease, transform 0.05s ease;
}
button:disabled { opacity: 0.55; cursor: not-allowed; }
button:active:not(:disabled) { transform: translateY(1px); }
.btn-primary {
  background: var(--emerald);
  color: var(--cream);
  border-color: #5c986e;
}
.btn-secondary {
  background: var(--surface-2);
  color: var(--cream);
  border-color: var(--border);
}
.btn-link {
  background: transparent;
  color: var(--teal);
  border: none;
  width: auto;
  padding: 6px 0;
  font-size: 13px;
  font-weight: 500;
}
.btn-danger {
  background: transparent;
  color: var(--danger);
  border-color: rgba(217, 107, 82, 0.45);
  width: auto;
  padding: 6px 12px;
  font-size: 13px;
}
.row-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}
.hidden { display: none; }
.divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 22px 0;
  color: var(--muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.divider::before, .divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--border);
}
.status {
  margin-top: 16px;
  font-size: 13px;
  min-height: 20px;
  color: var(--teal);
}
.status.err { color: var(--danger); }
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
  color: var(--muted);
  background: var(--void);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 12px;
}
.pk-list {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pk-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 14px;
}
.pk-meta { min-width: 0; }
.pk-label { font-weight: 600; font-size: 14px; color: var(--cream); }
.pk-id {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 260px;
}
.foot {
  margin-top: 22px;
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}
.foot a { color: var(--teal); text-decoration: none; }
.foot a:hover { text-decoration: underline; }
`;

const CLIENT_B64U_HELPERS = `
function b64uToBuf(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = str.replaceAll('-', '+').replaceAll('_', '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
function bufToB64u(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
`;

export function renderAuthPage({ oauth, clientName }) {
  const title = clientName ? `Sign in to ${clientName}` : 'the Tribe · Sovereign Sign-In';
  const pill = clientName
    ? `<div class="pill">Authorizing ${escapeHtml(clientName)}</div>`
    : '<div class="pill">id.overseer.ae · Sovereign Identity</div>';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)} — id.overseer.ae</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <main class="wrap">
    <section class="card">
      <p class="eyebrow">the Tribe · Overseer ID</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="sub">Sign in with a 6-digit email code on any device, or use a hardware passkey. No passwords, no seed phrases, no Big Tech lock-in.</p>
      ${pill}

      <div id="emailStep1">
        <label for="emailInput">Email address</label>
        <input id="emailInput" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254">
        <button id="btnSendOtp" class="btn-primary" type="button">Send 6-Digit Code</button>
      </div>

      <div id="emailStep2" class="hidden">
        <p class="sub" style="margin-bottom:12px;">Enter the 6-digit code sent to <strong id="sentEmailLabel"></strong> from <code>id@overseer.ae</code>.</p>
        <label for="otpInput">6-digit code</label>
        <input id="otpInput" class="otp-input" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" maxlength="6">
        <button id="btnVerifyOtp" class="btn-primary" type="button">Verify &amp; Sign In</button>
        <div class="row-actions">
          <button id="btnResendOtp" class="btn-link" type="button">Resend code</button>
          <button id="btnChangeEmail" class="btn-link" type="button">Use a different email</button>
        </div>
      </div>

      <div class="divider">or use a passkey</div>

      <button id="btnLogin" class="btn-secondary" type="button">Sign In with Passkey</button>

      <div style="margin-top:16px;">
        <label for="displayName">Display name (optional, for new passkey account)</label>
        <input id="displayName" type="text" maxlength="64" autocomplete="nickname" placeholder="e.g. Weaver">
        <button id="btnRegister" class="btn-secondary" type="button">Create New Passkey Account</button>
      </div>

      <div id="status" class="status" role="status" aria-live="polite"></div>
    </section>
    <p class="foot">Sovereign identity for the Tribe · <a href="https://overseer.ae">overseer.ae</a></p>
  </main>
  <script>
  const OAUTH = ${safeJsonForScript(oauth || null)};
  const statusEl = document.getElementById('status');
  function setStatus(msg, isErr) {
    statusEl.textContent = msg || '';
    statusEl.className = isErr ? 'status err' : 'status';
  }
  ${CLIENT_B64U_HELPERS}

  let pendingEmail = '';
  const emailStep1 = document.getElementById('emailStep1');
  const emailStep2 = document.getElementById('emailStep2');
  const emailInput = document.getElementById('emailInput');
  const otpInput = document.getElementById('otpInput');
  const sentEmailLabel = document.getElementById('sentEmailLabel');

  async function requestEmailCode(email) {
    const res = await fetch('/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, purpose: 'login' }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error === 'email_sender_not_configured'
        ? 'Email sign-in is not enabled yet on this server. Please use a passkey or check back shortly.'
        : (data.error_description || data.error || 'Could not send code'));
    }
    return data;
  }

  document.getElementById('btnSendOtp').addEventListener('click', async () => {
    const email = (emailInput.value || '').trim();
    if (!email) { setStatus('Please enter your email address.', true); return; }
    try {
      setStatus('Sending 6-digit code...');
      await requestEmailCode(email);
      pendingEmail = email;
      sentEmailLabel.textContent = email;
      emailStep1.classList.add('hidden');
      emailStep2.classList.remove('hidden');
      otpInput.value = '';
      otpInput.focus();
      setStatus('Code sent! Check your inbox (expires in 10 minutes).');
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Failed to send code', true);
    }
  });

  document.getElementById('btnResendOtp').addEventListener('click', async () => {
    if (!pendingEmail) return;
    try {
      setStatus('Resending 6-digit code...');
      await requestEmailCode(pendingEmail);
      setStatus('New code sent! Check your inbox.');
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Failed to resend code', true);
    }
  });

  document.getElementById('btnChangeEmail').addEventListener('click', () => {
    emailStep2.classList.add('hidden');
    emailStep1.classList.remove('hidden');
    emailInput.focus();
    setStatus('');
  });

  document.getElementById('btnVerifyOtp').addEventListener('click', async () => {
    const code = (otpInput.value || '').trim();
    if (!code) { setStatus('Please enter the 6-digit code.', true); return; }
    try {
      setStatus('Verifying code...');
      const res = await fetch('/email/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: pendingEmail,
          code,
          purpose: 'login',
          oauth: OAUTH || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || data.error || 'Verification failed');
      setStatus('Signed in! Redirecting...');
      window.location.assign(data.redirect_url || '/me');
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Verification failed', true);
    }
  });

  document.getElementById('btnRegister').addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      setStatus('Passkeys are not supported in this browser. Use Email + 6-Digit Code above.', true);
      return;
    }
    try {
      setStatus('Preparing passkey registration...');
      const displayName = (document.getElementById('displayName').value || '').trim();
      const optRes = await fetch('/webauthn/register/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ display_name: displayName || undefined }),
      });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Could not start registration');

      setStatus('Confirm with your device passkey...');
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: b64uToBuf(opts.challenge),
          rp: opts.rp,
          user: {
            id: b64uToBuf(opts.user.id),
            name: opts.user.name,
            displayName: opts.user.displayName,
          },
          pubKeyCredParams: opts.pubKeyCredParams,
          authenticatorSelection: opts.authenticatorSelection,
          attestation: opts.attestation || 'none',
          timeout: opts.timeout || 120000,
        },
      });
      if (!cred) throw new Error('Passkey creation cancelled');

      setStatus('Verifying passkey...');
      const transports = typeof cred.response.getTransports === 'function' ? cred.response.getTransports() : [];
      const verifyRes = await fetch('/webauthn/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: cred.id,
          rawId: bufToB64u(cred.rawId),
          label: navigator.platform || 'Primary Passkey',
          oauth: OAUTH || undefined,
          response: {
            clientDataJSON: bufToB64u(cred.response.clientDataJSON),
            attestationObject: bufToB64u(cred.response.attestationObject),
            transports,
          },
        }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(data.error_description || data.error || 'Verification failed');
      setStatus('Account created. Redirecting...');
      window.location.assign(data.redirect_url || '/me');
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Registration error', true);
    }
  });

  document.getElementById('btnLogin').addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      setStatus('Passkeys are not supported in this browser. Use Email + 6-Digit Code above.', true);
      return;
    }
    try {
      setStatus('Requesting passkey challenge...');
      const optRes = await fetch('/webauthn/login/options', { method: 'POST' });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Could not start sign-in');

      setStatus('Confirm with your device passkey...');
      const cred = await navigator.credentials.get({
        publicKey: {
          challenge: b64uToBuf(opts.challenge),
          rpId: opts.rpId,
          userVerification: opts.userVerification || 'required',
          timeout: opts.timeout || 120000,
        },
      });
      if (!cred) throw new Error('Sign-in cancelled');

      setStatus('Verifying signature...');
      const verifyRes = await fetch('/webauthn/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: cred.id,
          rawId: bufToB64u(cred.rawId),
          oauth: OAUTH || undefined,
          response: {
            clientDataJSON: bufToB64u(cred.response.clientDataJSON),
            authenticatorData: bufToB64u(cred.response.authenticatorData),
            signature: bufToB64u(cred.response.signature),
            userHandle: cred.response.userHandle ? bufToB64u(cred.response.userHandle) : null,
          },
        }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(data.error_description || data.error || 'Sign-in failed');
      setStatus('Signed in. Redirecting...');
      window.location.assign(data.redirect_url || '/me');
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Sign-in error', true);
    }
  });
  </script>
</body>
</html>`;
}

export function renderMePage({ account, passkeys }) {
  const hasVerifiedEmail = Boolean(account.email && account.email_verified_at);
  const canDeleteAnyPasskey = passkeys.length > 1 || hasVerifiedEmail;

  const listHtml = passkeys.length > 0
    ? passkeys
        .map(
          (pk) => `
      <li class="pk-item">
        <div class="pk-meta">
          <div class="pk-label">${escapeHtml(pk.label || 'Passkey')}</div>
          <div class="pk-id">ID: ${escapeHtml(pk.credential_id)}</div>
        </div>
        ${canDeleteAnyPasskey ? `<button class="btn-danger" type="button" data-delete="${escapeHtml(pk.credential_id)}">Remove</button>` : ''}
      </li>`,
        )
        .join('')
    : '<li class="pk-item"><div class="pk-meta"><div class="pk-label">No passkeys attached yet</div><div class="pk-id">Add a passkey for one-tap login &amp; future smart-wallet NFTs.</div></div></li>';

  const emailSectionHtml = hasVerifiedEmail
    ? `
      <div class="divider">verified email</div>
      <div class="mono">${escapeHtml(account.email)} · verified</div>
    `
    : `
      <div class="divider">link email for cross-device sign-in</div>
      <div id="linkStep1">
        <label for="linkEmailInput">Add an email to sign in on any desktop or mobile browser</label>
        <input id="linkEmailInput" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254">
        <button id="btnLinkSend" class="btn-secondary" type="button">Send 6-Digit Verification Code</button>
      </div>
      <div id="linkStep2" class="hidden">
        <label for="linkOtpInput">Enter the 6-digit code sent to <strong id="linkSentLabel"></strong></label>
        <input id="linkOtpInput" class="otp-input" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" maxlength="6">
        <button id="btnLinkVerify" class="btn-primary" type="button">Verify &amp; Link Email</button>
      </div>
    `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Your Tribe Identity — id.overseer.ae</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <main class="wrap">
    <section class="card">
      <p class="eyebrow">the Tribe · Overseer ID</p>
      <h1>${escapeHtml(account.display_name || account.email || 'Tribe Member')}</h1>
      <p class="sub">Manage your cross-device email and hardware passkeys. Your Tribe ID stays the same across every connected app.</p>
      <div class="mono">Account ID: ${escapeHtml(account.id)}</div>

      ${emailSectionHtml}

      <div class="divider">passkeys (${passkeys.length})</div>
      <ul class="pk-list">${listHtml}</ul>

      <div class="divider">add passkey</div>
      <label for="backupLabel">Passkey label (optional)</label>
      <input id="backupLabel" type="text" maxlength="64" placeholder="e.g. Phone, Laptop, Hardware Key">
      <button id="btnAddPasskey" class="btn-primary" type="button">${passkeys.length > 0 ? 'Add Backup Passkey' : 'Add Passkey'}</button>

      <div id="status" class="status" role="status" aria-live="polite"></div>

      <div style="margin-top:20px;">
        <a href="/logout" style="display:block;text-align:center;color:var(--muted);font-size:13px;text-decoration:none;">Sign out of id.overseer.ae</a>
      </div>
    </section>
    <p class="foot">Sovereign identity for the Tribe · <a href="https://overseer.ae">overseer.ae</a></p>
  </main>
  <script>
  const statusEl = document.getElementById('status');
  function setStatus(msg, isErr) {
    statusEl.textContent = msg || '';
    statusEl.className = isErr ? 'status err' : 'status';
  }
  ${CLIENT_B64U_HELPERS}

  const btnLinkSend = document.getElementById('btnLinkSend');
  if (btnLinkSend) {
    let pendingLinkEmail = '';
    const linkStep1 = document.getElementById('linkStep1');
    const linkStep2 = document.getElementById('linkStep2');
    const linkEmailInput = document.getElementById('linkEmailInput');
    const linkOtpInput = document.getElementById('linkOtpInput');
    const linkSentLabel = document.getElementById('linkSentLabel');

    btnLinkSend.addEventListener('click', async () => {
      const email = (linkEmailInput.value || '').trim();
      if (!email) { setStatus('Please enter an email address.', true); return; }
      try {
        setStatus('Sending verification code...');
        const res = await fetch('/email/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, purpose: 'link' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not send verification code');
        pendingLinkEmail = email;
        linkSentLabel.textContent = email;
        linkStep1.classList.add('hidden');
        linkStep2.classList.remove('hidden');
        linkOtpInput.focus();
        setStatus('Verification code sent! Check your inbox.');
      } catch (err) {
        setStatus(err && err.message ? err.message : 'Failed to send code', true);
      }
    });

    document.getElementById('btnLinkVerify').addEventListener('click', async () => {
      const code = (linkOtpInput.value || '').trim();
      if (!code) { setStatus('Please enter the 6-digit code.', true); return; }
      try {
        setStatus('Verifying email...');
        const res = await fetch('/email/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: pendingLinkEmail, code, purpose: 'link' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Verification failed');
        window.location.reload();
      } catch (err) {
        setStatus(err && err.message ? err.message : 'Verification failed', true);
      }
    });
  }

  document.getElementById('btnAddPasskey').addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      setStatus('Passkeys are not supported in this browser.', true);
      return;
    }
    try {
      setStatus('Preparing passkey...');
      const label = (document.getElementById('backupLabel').value || '').trim();
      const optRes = await fetch('/webauthn/register/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ add_to_current_account: true }),
      });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Could not start passkey registration');

      setStatus('Confirm on your device...');
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: b64uToBuf(opts.challenge),
          rp: opts.rp,
          user: {
            id: b64uToBuf(opts.user.id),
            name: opts.user.name,
            displayName: opts.user.displayName,
          },
          pubKeyCredParams: opts.pubKeyCredParams,
          authenticatorSelection: opts.authenticatorSelection,
          excludeCredentials: (opts.excludeCredentials || []).map(c => ({ type: c.type, id: b64uToBuf(c.id) })),
          attestation: opts.attestation || 'none',
          timeout: opts.timeout || 120000,
        },
      });
      if (!cred) throw new Error('Cancelled');

      const transports = typeof cred.response.getTransports === 'function' ? cred.response.getTransports() : [];
      const verifyRes = await fetch('/webauthn/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: cred.id,
          rawId: bufToB64u(cred.rawId),
          label: label || undefined,
          response: {
            clientDataJSON: bufToB64u(cred.response.clientDataJSON),
            attestationObject: bufToB64u(cred.response.attestationObject),
            transports,
          },
        }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(data.error || 'Failed to register passkey');
      window.location.reload();
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Error adding passkey', true);
    }
  });

  for (const btn of document.querySelectorAll('[data-delete]')) {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete');
      setStatus('Removing passkey...');
      const res = await fetch('/me/passkeys/' + encodeURIComponent(id), { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || 'Could not remove passkey', true);
        return;
      }
      window.location.reload();
    });
  }
  </script>
</body>
</html>`;
}
