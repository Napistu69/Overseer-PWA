// Sovereign, zero-CDN, Void Center HTML UI for id.overseer.ae (/authorize and /me).
// Palette adheres to Color Doctrine (FND-004 v1.4): obsidian Void Center, stone cream text,
// emerald Observer, teal aurora knowledge accents, and copper gold highlights.

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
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
input[type="text"] {
  width: 100%;
  padding: 11px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--void);
  color: var(--cream);
  font-size: 15px;
  margin-bottom: 14px;
}
input[type="text"]:focus {
  outline: none;
  border-color: var(--teal);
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
.btn-danger {
  background: transparent;
  color: var(--danger);
  border-color: rgba(217, 107, 82, 0.45);
  width: auto;
  padding: 6px 12px;
  font-size: 13px;
}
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
  padding: 10px;
}
.pk-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface-2);
  margin-bottom: 10px;
}
.pk-meta { font-size: 13px; }
.pk-meta small { display: block; color: var(--muted); font-size: 12px; }
.foot {
  margin-top: 20px;
  text-align: center;
  font-size: 12px;
  color: var(--muted);
}
.foot a { color: var(--teal); text-decoration: none; }
`;

const WEBAUTHN_CLIENT_JS = `
function b64uToBuf(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
function bufToB64u(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
`;

export function renderAuthPage({ oauth, clientName }) {
  const subtitle = oauth
    ? `Sign in with your device passkey to continue to ${clientName}. Your private key stays inside your device.`
    : `Sign in with your device passkey to manage your sovereign Tribe identity. No seed phrases, no custodial keys.`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Overseer ID · Sovereign Passkey Sign-In</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <main class="wrap">
    <section class="card">
      <p class="eyebrow">id.overseer.ae · the Tribe</p>
      <h1>Sovereign Passkey</h1>
      ${oauth ? `<span class="pill">Authorizing ${escapeHtml(clientName)}</span>` : ''}
      <p class="sub">${escapeHtml(subtitle)}</p>

      <button id="btn-login" class="btn-primary" type="button">Sign in with Passkey</button>

      <div class="divider">or create a new Tribe account</div>

      <label for="display-name">Display name (optional)</label>
      <input id="display-name" type="text" maxlength="64" placeholder="e.g. Seeker" autocomplete="username webauthn" />
      <label for="key-label">Device label (optional)</label>
      <input id="key-label" type="text" maxlength="64" placeholder="e.g. Workstation Windows Hello" />
      <button id="btn-register" class="btn-secondary" type="button">Create Account with Passkey</button>

      <div id="status" class="status" role="status" aria-live="polite"></div>
    </section>
    <p class="foot">ES256 (P-256) hardware-backed WebAuthn · Zero private-key custody</p>
  </main>

  <script>
  const OAUTH_CTX = ${safeJsonForScript(oauth || null)};
  ${WEBAUTHN_CLIENT_JS}
  const statusEl = document.getElementById('status');
  const btnLogin = document.getElementById('btn-login');
  const btnRegister = document.getElementById('btn-register');

  function setStatus(msg, isErr) {
    statusEl.textContent = msg;
    statusEl.className = isErr ? 'status err' : 'status';
  }
  function setBusy(busy) {
    btnLogin.disabled = busy;
    btnRegister.disabled = busy;
  }

  btnLogin.addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      setStatus('This browser does not support WebAuthn passkeys.', true);
      return;
    }
    setBusy(true);
    setStatus('Waiting for your authenticator...');
    try {
      const optRes = await fetch('/webauthn/login/options', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Could not start passkey sign-in');

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: b64uToBuf(opts.challenge),
          rpId: opts.rpId,
          userVerification: opts.userVerification || 'required',
          timeout: opts.timeout || 120000,
        },
      });
      if (!assertion) throw new Error('Passkey sign-in was cancelled');

      const verifyRes = await fetch('/webauthn/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: assertion.id,
          rawId: bufToB64u(assertion.rawId),
          response: {
            clientDataJSON: bufToB64u(assertion.response.clientDataJSON),
            authenticatorData: bufToB64u(assertion.response.authenticatorData),
            signature: bufToB64u(assertion.response.signature),
            userHandle: assertion.response.userHandle ? bufToB64u(assertion.response.userHandle) : null,
          },
          oauth: OAUTH_CTX,
        }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(data.error || 'Passkey verification failed');
      setStatus('Verified. Redirecting...');
      window.location.href = data.redirect_url || '/me';
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Sign-in failed', true);
      setBusy(false);
    }
  });

  btnRegister.addEventListener('click', async () => {
    if (!window.PublicKeyCredential) {
      setStatus('This browser does not support WebAuthn passkeys.', true);
      return;
    }
    setBusy(true);
    setStatus('Creating your sovereign passkey...');
    try {
      const displayName = document.getElementById('display-name').value.trim();
      const label = document.getElementById('key-label').value.trim();
      const optRes = await fetch('/webauthn/register/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ display_name: displayName || undefined }),
      });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Could not start registration');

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
      if (!cred) throw new Error('Passkey creation was cancelled');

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
          oauth: OAUTH_CTX,
        }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(data.error || 'Registration failed');
      setStatus('Account created. Redirecting...');
      window.location.href = data.redirect_url || '/me';
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Registration failed', true);
      setBusy(false);
    }
  });
  </script>
</body>
</html>`;
}

export function renderMePage({ account, passkeys }) {
  const canDelete = passkeys.length > 1;
  const pkRows = passkeys.map((pk) => {
    const label = escapeHtml(pk.label || 'Unnamed Passkey');
    const created = new Date(pk.created_at).toISOString().slice(0, 10);
    const shortPub = escapeHtml(`${pk.pubkey_p256.slice(0, 18)}…${pk.pubkey_p256.slice(-10)}`);
    return `<div class="pk-item">
      <div class="pk-meta">
        <strong>${label}</strong>
        <small>P-256: ${shortPub} · Added ${created}</small>
      </div>
      <button class="btn-danger" data-delete="${escapeHtml(pk.credential_id)}" ${canDelete ? '' : 'disabled title="Add a backup passkey before removing your last one"'}>Remove</button>
    </div>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Overseer ID · Passkey Management</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <main class="wrap">
    <section class="card">
      <p class="eyebrow">id.overseer.ae · the Tribe</p>
      <h1>${escapeHtml(account.display_name || 'Tribe Member')}</h1>
      <p class="sub">Your sovereign passkey identity. Add a second device passkey for hardware-loss recovery.</p>

      <label>Tribe Subject ID (sub)</label>
      <div class="mono" style="margin-bottom: 18px;">${escapeHtml(account.id)}</div>

      <label>Registered Passkeys (${passkeys.length})</label>
      <div id="pk-list">${pkRows}</div>

      <div class="divider">Add backup passkey</div>
      <label for="backup-label">New device label</label>
      <input id="backup-label" type="text" maxlength="64" placeholder="e.g. Phone Face ID / YubiKey" />
      <button id="btn-add" class="btn-primary" type="button">Add Backup Passkey</button>

      <div id="status" class="status" role="status" aria-live="polite"></div>

      <div style="margin-top: 20px;">
        <a href="/logout" style="text-decoration:none;"><button class="btn-secondary" type="button">Sign Out</button></a>
      </div>
    </section>
  </main>

  <script>
  ${WEBAUTHN_CLIENT_JS}
  const statusEl = document.getElementById('status');
  function setStatus(msg, isErr) {
    statusEl.textContent = msg;
    statusEl.className = isErr ? 'status err' : 'status';
  }

  document.getElementById('btn-add').addEventListener('click', async () => {
    setStatus('Waiting for your new authenticator...');
    try {
      const label = document.getElementById('backup-label').value.trim();
      const optRes = await fetch('/webauthn/register/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ add_to_current_account: true }),
      });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Failed to start backup passkey registration');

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
      if (!verifyRes.ok) throw new Error(data.error || 'Failed to register backup passkey');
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
