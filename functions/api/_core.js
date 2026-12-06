// 账号 + 进度同步：核心实现（唯一一份，Pages Functions 与 Worker 共用）
//
// 路由（对外挂载在 /api 下，内部按剥掉前缀后的路径分发）
//   POST /auth/register  { username, password } -> { token, user }
//   POST /auth/login     { username, password } -> { token, user }
//   POST /auth/logout    (Bearer)               -> { ok }
//   GET  /me             (Bearer)               -> { user, profile }
//   PUT  /profile        (Bearer)               -> { profile }
//   POST /auth/password  (Bearer)               -> { ok }
//   POST /auth/rename    (Bearer)               -> { user }
//   GET  /state          (Bearer)               -> 进度 JSON
//   PUT  /state          (Bearer)               -> { ok }
//
// KV 键
//   user:<username>   { salt, hash, createdAt, profile }
//   state:<username>  进度 JSON（整块快照）
//   session:<token>   { user }  TTL 30 天
//
// 为什么搬家：页面在 xxx.pages.dev，接口原先在 xxx.workers.dev，虽然都是 Cloudflare，
// 但 workers.dev 这个域名在国内 DNS 层被投毒（不同 DNS 返回不同假 IP），手机端拿不到
// 真实地址，请求一直挂起到超时，表现为「连接超时，请检查网络」。把接口挂到 Pages 的
// /api/* 下，与页面同域名同源，既绕开投毒，也顺带免掉 CORS 预检。
//
// 密码哈希用单次 SHA-256(salt:password)。这个强度低于 PBKDF2，但 Workers/Pages Functions
// 免费版每请求只有 10ms CPU，PBKDF2 十万次迭代必然超时被打断。对「背单词进度」这类数据
// 够用；真要升级得换付费计划或在客户端预先做慢哈希。

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
  'access-control-max-age': '86400',
};

// 进度合并（多设备并集），与浏览器共用同一份实现，保证两边算法一致。
import { mergeStates } from '../../src/merge.js';

const SESSION_TTL = 60 * 60 * 24 * 30;

function send(data, status = 200) {
  return new Response(typeof data === 'string' ? data : JSON.stringify(data), {
    status,
    headers: { ...CORS, 'content-type': 'application/json' },
  });
}

// Pages 把本文件挂在 /api/* 下，Worker 直挂根路径。两种挂载点都兼容：
//   /api            -> /
//   /api/auth/login -> /auth/login
//   /auth/login     -> /auth/login（Worker 场景原样返回）
function apiPath(request) {
  const p = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
  if (p === '/api') return '/';
  if (p.startsWith('/api/')) return p.slice(4);
  return p;
}

function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function normUser(v) {
  return String(v || '').trim();
}

async function newSession(env, user) {
  const token = randomHex(32);
  await env.STATE.put(`session:${token}`, JSON.stringify({ user }), { expirationTtl: SESSION_TTL });
  return token;
}

function bearerToken(request) {
  const h = request.headers.get('authorization') || '';
  return h.replace(/^Bearer\s+/i, '').trim();
}

async function bearerUser(env, request) {
  const token = bearerToken(request);
  if (!token) return null;
  const raw = await env.STATE.get(`session:${token}`);
  if (!raw) return null;
  try { return JSON.parse(raw).user || null; } catch (e) { return null; }
}

export async function handleApi(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  const path = apiPath(request);
  const method = request.method;

  // KV 没绑定时，任何账号操作都会 500。给一句能自解释的提示，省得排查时猜。
  if (!env || !env.STATE) {
    return send({ error: '服务端未绑定 KV（Pages 项目设置里需要为 functions 添加 STATE 绑定）' }, 500);
  }

  try {
    if (path === '/auth/register' && method === 'POST') {
      const body = await request.json();
      const user = normUser(body.username);
      const password = String(body.password || '');
      if (user.length < 2) return send({ error: '用户名至少 2 个字符' }, 400);
      if (user.length > 32) return send({ error: '用户名最多 32 个字符' }, 400);
      if (password.length < 6) return send({ error: '密码至少 6 位' }, 400);

      const ukey = `user:${user}`;
      if (await env.STATE.get(ukey)) return send({ error: '该用户名已注册' }, 409);

      const salt = randomHex(16);
      const hash = await sha256Hex(`${salt}:${password}`);
      await env.STATE.put(ukey, JSON.stringify({ salt, hash, createdAt: Date.now() }));
      const token = await newSession(env, user);
      return send({ token, user });
    }

    if (path === '/auth/login' && method === 'POST') {
      const body = await request.json();
      const user = normUser(body.username);
      const password = String(body.password || '');
      const raw = await env.STATE.get(`user:${user}`);
      if (!raw) return send({ error: '用户名不存在' }, 401);
      const rec = JSON.parse(raw);
      const hash = await sha256Hex(`${rec.salt}:${password}`);
      if (hash !== rec.hash) return send({ error: '密码错误' }, 401);
      const token = await newSession(env, user);
      return send({ token, user });
    }

    if (path === '/auth/logout' && method === 'POST') {
      const token = bearerToken(request);
      if (token) await env.STATE.delete(`session:${token}`);
      return send({ ok: true });
    }

    if (path === '/me' && method === 'GET') {
      const user = await bearerUser(env, request);
      if (!user) return send({ error: '未登录或会话已过期' }, 401);
      const rec = JSON.parse(await env.STATE.get(`user:${user}`) || '{}');
      return send({ user, profile: rec.profile || {} });
    }

    // 昵称、头像色等资料，存在 user:<用户名> 记录里
    if (path === '/profile' && method === 'PUT') {
      const user = await bearerUser(env, request);
      if (!user) return send({ error: '未登录或会话已过期' }, 401);
      const ukey = `user:${user}`;
      const raw = await env.STATE.get(ukey);
      const rec = raw ? JSON.parse(raw) : null;
      if (!rec) return send({ error: '账号数据丢失' }, 404);
      let body;
      try { body = await request.json(); }
      catch (e) { return send({ error: 'invalid json' }, 400); }
      const patch = {};
      if (typeof body.nickname === 'string') patch.nickname = body.nickname.trim().slice(0, 24);
      if (typeof body.color === 'string') patch.color = body.color.slice(0, 24);
      rec.profile = { ...(rec.profile || {}), ...patch };
      await env.STATE.put(ukey, JSON.stringify(rec));
      return send({ profile: rec.profile });
    }

    if (path === '/auth/password' && method === 'POST') {
      const user = await bearerUser(env, request);
      if (!user) return send({ error: '未登录或会话已过期' }, 401);
      const body = await request.json();
      const oldPass = String(body.oldPassword || '');
      const newPass = String(body.newPassword || '');
      if (newPass.length < 6) return send({ error: '新密码至少 6 位' }, 400);
      const ukey = `user:${user}`;
      const rec = JSON.parse(await env.STATE.get(ukey) || 'null');
      if (!rec) return send({ error: '账号数据丢失' }, 404);
      if (await sha256Hex(`${rec.salt}:${oldPass}`) !== rec.hash) {
        return send({ error: '原密码错误' }, 401);
      }
      rec.salt = randomHex(16);
      rec.hash = await sha256Hex(`${rec.salt}:${newPass}`);
      await env.STATE.put(ukey, JSON.stringify(rec));
      return send({ ok: true });
    }

    if (path === '/auth/rename' && method === 'POST') {
      const user = await bearerUser(env, request);
      if (!user) return send({ error: '未登录或会话已过期' }, 401);
      const body = await request.json();
      const next = normUser(body.newUsername);
      if (next.length < 2) return send({ error: '用户名至少 2 个字符' }, 400);
      if (next.length > 32) return send({ error: '用户名最多 32 个字符' }, 400);
      if (next === user) return send({ user });

      const oldKey = `user:${user}`;
      const newKey = `user:${next}`;
      if (await env.STATE.get(newKey)) return send({ error: '该用户名已被占用' }, 409);

      const rec = await env.STATE.get(oldKey);
      if (!rec) return send({ error: '账号数据丢失' }, 404);
      await env.STATE.put(newKey, rec);
      await env.STATE.delete(oldKey);

      const oldState = await env.STATE.get(`state:${user}`);
      if (oldState) {
        await env.STATE.put(`state:${next}`, oldState);
        await env.STATE.delete(`state:${user}`);
      }
      // 会话里记的是用户名，改名后必须同步更新，否则下一次请求就找不到自己
      const token = bearerToken(request);
      if (token) {
        await env.STATE.put(`session:${token}`, JSON.stringify({ user: next }), { expirationTtl: SESSION_TTL });
      }
      return send({ user: next });
    }

    if (path === '/state' && method === 'GET') {
      const user = await bearerUser(env, request);
      if (!user) return send({ error: '未登录或会话已过期' }, 401);
      const val = await env.STATE.get(`state:${user}`);
      return send(val || '{}');
    }

    if (path === '/state' && method === 'PUT') {
      const user = await bearerUser(env, request);
      if (!user) return send({ error: '未登录或会话已过期' }, 401);
      let body;
      try { body = await request.json(); }
      catch (e) { return send({ error: 'invalid json' }, 400); }

      // 关键：不是覆盖，是**和云端已有数据求并集**。
      // 两台设备各斩一批词时，谁后上传都不会吞掉对方。合并规则见 src/merge.js。
      const key = `state:${user}`;
      const prevRaw = await env.STATE.get(key);
      let prev = {};
      if (prevRaw) {
        try { prev = JSON.parse(prevRaw); } catch (e) { prev = {}; }
      }
      const merged = mergeStates(body, prev);   // 本机（新）优先取 settings，其余按规则并集
      await env.STATE.put(key, JSON.stringify(merged));
      return send({
        ok: true,
        merged: true,
        statuses: Object.keys(merged.statuses || {}).length,
        slashes: Object.keys(merged.slashLog || {}).length,
      });
    }

    if (path === '/' && method === 'GET') {
      return send({ service: 'cet-study-sync', via: 'pages-functions', ok: true });
    }

    return send({ error: 'not found', path }, 404);
  } catch (e) {
    return send({ error: String(e && e.message ? e.message : e) }, 500);
  }
}
