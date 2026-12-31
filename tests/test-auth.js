const assert = require('assert');
const net = require('net');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const { buildWelcomeEmail, sendWelcomeEmail } = require('../services/email');

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

function extractCookieHeader(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean);
  const cookies = [];
  for (const entry of raw) {
    const first = entry.split(';')[0];
    if (first) cookies.push(first);
  }
  return cookies.join('; ');
}

async function req(endpoint, { method = 'GET', body, cookie, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';
  if (cookie) reqHeaders['Cookie'] = cookie;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: 'manual'
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (_) {}
  return { status: res.status, headers: res.headers, json, text, cookie: extractCookieHeader(res) };
}

async function runTests() {
  const uniqueEmail = `AuthTest+${Date.now()}@Example.COM`;
  const normalizedEmail = uniqueEmail.toLowerCase();
  const password = 'Password123!';
  const newPassword = 'NewPassword456!';
  let createdUserId = null;

  const db = await open({
    filename: path.join(__dirname, '..', 'data', 'ai-services.db'),
    driver: sqlite3.Database
  });

  try {
    // 1. Register validation errors
    let r = await req('/api/auth/register', { method: 'POST', body: { email: 'not-an-email', password } });
    assert.strictEqual(r.status, 400, `Expected 400 for invalid email, got ${r.status}`);

    r = await req('/api/auth/register', { method: 'POST', body: { email: uniqueEmail, password: '123' } });
    assert.strictEqual(r.status, 400, `Expected 400 for short password, got ${r.status}`);

    r = await req('/api/auth/register', { method: 'POST', body: { email: uniqueEmail, password: '      ' } });
    assert.strictEqual(r.status, 400, `Expected 400 for whitespace password, got ${r.status}`);

    r = await req('/api/auth/register', { method: 'POST', body: { email: uniqueEmail, password, confirmPassword: 'wrong' } });
    assert.strictEqual(r.status, 400, `Expected 400 for mismatched confirmPassword, got ${r.status}`);

    // 2. Register with surrounding spaces & mixed case email
    r = await req('/api/auth/register', {
      method: 'POST',
      body: { email: `  ${uniqueEmail}  `, password, confirmPassword: password }
    });
    assert.strictEqual(r.status, 201, `Expected 201 on register, got ${r.status}: ${r.text}`);
    assert.strictEqual(r.json.user.email, normalizedEmail, 'Email should be normalized to lowercase');
    assert.ok(r.cookie.includes('token='), 'Register should set token cookie');
    assert.ok((r.headers.get('cache-control') || '').includes('no-store'), 'Register should set Cache-Control: no-store');
    createdUserId = r.json.user.id;
    let sessionCookie = r.cookie;

    // 3. Duplicate registration (different case)
    r = await req('/api/auth/register', { method: 'POST', body: { email: normalizedEmail.toUpperCase(), password } });
    assert.strictEqual(r.status, 409, `Expected 409 for duplicate email, got ${r.status}`);

    // 4. /api/auth/me succeeds with cookie
    r = await req('/api/auth/me', { cookie: sessionCookie });
    assert.strictEqual(r.status, 200, `Expected 200 on /me, got ${r.status}`);
    assert.strictEqual(r.json.user.email, normalizedEmail);
    assert.ok((r.headers.get('cache-control') || '').includes('no-store'), '/me should set Cache-Control: no-store');

    // 5. Logout clears cookie properly
    r = await req('/api/auth/logout', { method: 'POST', cookie: sessionCookie });
    assert.strictEqual(r.status, 200, `Expected 200 on logout, got ${r.status}`);
    const setCookies = r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie')].filter(Boolean);
    assert.ok(setCookies.some(c => c.startsWith('token=;') || c.includes('Expires=Thu, 01 Jan 1970')), 'Logout must clear token cookie');

    // 6. Login validation & malformed payload safety (no crash!)
    r = await req('/api/auth/login', { method: 'POST', body: { email: uniqueEmail } });
    assert.strictEqual(r.status, 400, `Expected 400 for missing password, got ${r.status}`);

    r = await req('/api/auth/login', { method: 'POST', body: { email: uniqueEmail, password: { bad: true } } });
    assert.strictEqual(r.status, 400, `Expected 400 for non-string password, got ${r.status}`);

    r = await req('/api/auth/login', { method: 'POST', body: { email: uniqueEmail, password: 'WrongPassword!' } });
    assert.strictEqual(r.status, 401, `Expected 401 for wrong password, got ${r.status}`);

    // 7. Login succeeds with mixed-case + trimmed email
    r = await req('/api/auth/login', { method: 'POST', body: { email: `  ${uniqueEmail}  `, password } });
    assert.strictEqual(r.status, 200, `Expected 200 on login, got ${r.status}: ${r.text}`);
    assert.strictEqual(r.json.user.email, normalizedEmail);
    assert.ok(r.cookie.includes('token='), 'Login should set token cookie');
    sessionCookie = r.cookie;

    // 8. Change password works
    r = await req('/api/auth/change-password', {
      method: 'POST',
      cookie: sessionCookie,
      body: { currentPassword: 'WrongCurrent!', newPassword, confirmPassword: newPassword }
    });
    assert.strictEqual(r.status, 401, `Expected 401 for wrong current password, got ${r.status}`);

    r = await req('/api/auth/change-password', {
      method: 'POST',
      cookie: sessionCookie,
      body: { currentPassword: password, newPassword, confirmPassword: newPassword }
    });
    assert.strictEqual(r.status, 200, `Expected 200 on change-password, got ${r.status}: ${r.text}`);
    sessionCookie = r.cookie || sessionCookie;

    // Old password fails, new password succeeds
    r = await req('/api/auth/login', { method: 'POST', body: { email: normalizedEmail, password } });
    assert.strictEqual(r.status, 401, 'Old password should no longer work');

    r = await req('/api/auth/login', { method: 'POST', body: { email: normalizedEmail, password: newPassword } });
    assert.strictEqual(r.status, 200, 'New password should work');
    sessionCookie = r.cookie;

    // 9. Deactivated user cannot access /me or log in
    await db.run('UPDATE users SET is_active = 0 WHERE id = ?', [createdUserId]);
    r = await req('/api/auth/me', { cookie: sessionCookie });
    assert.strictEqual(r.status, 403, `Expected 403 for deactivated user on /me, got ${r.status}`);

    r = await req('/api/auth/login', { method: 'POST', body: { email: normalizedEmail, password: newPassword } });
    assert.strictEqual(r.status, 403, `Expected 403 for deactivated user on login, got ${r.status}`);

    // 10. Static pages /login and /register serve 200 HTML
    r = await req('/login');
    assert.strictEqual(r.status, 200);
    assert.ok(r.text.includes('Sign In') && r.text.includes('toggle-password'));

    r = await req('/register');
    assert.strictEqual(r.status, 200);
    assert.ok(r.text.includes('Create Account') && r.text.includes('confirm-password'));

    // 11. Welcome email template & SMTP delivery test via local mock SMTP server
    const preview = buildWelcomeEmail('alice+test@example.com');
    assert.strictEqual(preview.subject, 'Welcome to AI Entity Directory!');
    assert.ok(preview.text.includes('alice+test@example.com'));
    assert.ok(preview.html.includes('Welcome to AI Entity') && preview.html.includes('alice+test@example.com'));

    const xssPreview = buildWelcomeEmail('<script>alert(1)</script>@example.com');
    assert.ok(!xssPreview.html.includes('<script>'), 'Welcome email HTML must escape special characters');

    // Test real nodemailer SMTP transmission against an ephemeral local SMTP server
    const received = { rcptTo: '', data: '' };
    const smtpServer = net.createServer((socket) => {
      let inData = false;
      let buffer = '';
      socket.write('220 localhost MockSMTP\r\n');
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        if (inData) {
          const endIdx = buffer.indexOf('\r\n.\r\n');
          if (endIdx !== -1) {
            received.data += buffer.slice(0, endIdx);
            buffer = buffer.slice(endIdx + 5);
            inData = false;
            socket.write('250 OK queued\r\n');
          }
          return;
        }
        let nlIdx;
        while ((nlIdx = buffer.indexOf('\r\n')) !== -1) {
          const line = buffer.slice(0, nlIdx);
          buffer = buffer.slice(nlIdx + 2);
          const upper = line.toUpperCase();
          if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
            socket.write('250 localhost\r\n');
          } else if (upper.startsWith('MAIL FROM:')) {
            socket.write('250 OK\r\n');
          } else if (upper.startsWith('RCPT TO:')) {
            received.rcptTo = line;
            socket.write('250 OK\r\n');
          } else if (upper === 'DATA') {
            inData = true;
            socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
            break;
          } else if (upper === 'QUIT') {
            socket.write('221 Bye\r\n');
            socket.end();
          } else {
            socket.write('250 OK\r\n');
          }
        }
      });
    });

    await new Promise((resolve) => smtpServer.listen(0, '127.0.0.1', resolve));
    const mockPort = smtpServer.address().port;
    const prevEnv = {
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_SECURE: process.env.SMTP_SECURE,
      EMAIL_FROM: process.env.EMAIL_FROM
    };
    try {
      delete process.env.RESEND_API_KEY;
      process.env.SMTP_HOST = '127.0.0.1';
      process.env.SMTP_PORT = String(mockPort);
      process.env.SMTP_SECURE = 'false';
      process.env.EMAIL_FROM = 'AI Entity <hello@aientity.co.uk>';

      const emailRes = await sendWelcomeEmail(normalizedEmail);
      assert.strictEqual(emailRes.sent, true);
      assert.strictEqual(emailRes.provider, 'smtp');
      assert.ok(received.rcptTo.toLowerCase().includes(normalizedEmail), 'SMTP RCPT TO should match registered user');
      assert.ok(received.data.includes('Welcome to AI Entity Directory!'), 'SMTP payload should contain welcome subject');
    } finally {
      for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      await new Promise((resolve) => smtpServer.close(resolve));
    }

    console.log('✅ All 11 registration, login, session, password change, deactivation & welcome email tests passed!');
  } finally {
    if (createdUserId) {
      await db.run('DELETE FROM users WHERE id = ?', [createdUserId]);
    }
    await db.close();
  }
}

runTests().catch(err => {
  console.error('❌ Auth tests failed:', err);
  process.exit(1);
});
