// 多设备同步：只在**已登录**时启用。游客是纯本地，不联网。
// 接口是同源 `/api/state`（见 functions/api/_core.js），每次请求带 Bearer token。
//
// 2026-12-06 重写，修「换设备登录后进度没同步」：
//
// 旧逻辑的致命缺陷是「拉不到 = 云端为空」。
//   拉取超时 3s 一过（进度快照约 392KB，手机 4G 下经常不够）就进 catch，
//   remoteHasData 仍是 false，紧接着执行「远端为空 → 推本机上去」，
//   于是新设备上的空进度把云端真实进度覆盖掉了。两台设备随后都读到空，表现为"没同步"。
//
// 现在的规则是**云端权威**：
//   1. 拉取超时提到 12s，和登录请求一致；
//   2. 结果分三态 ok / empty / fail，只有**确认** empty 才允许推送；
//   3. fail（超时、401、5xx）一律不推，宁可这次不同步，也不覆盖云端；
//   4. 同步状态对外暴露（syncStatus），界面能显示，不再静默失败。

import { auth } from './auth.js';
import { mergeStates, stateSig } from './merge.js';

const PULL_TIMEOUT = 12000;
const PUSH_TIMEOUT = 12000;

function timed(ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return { signal: ctrl.signal, clear: () => clearTimeout(timer) };
}

// idle | pulling | ok | empty | fail | auth | off
let status = { state: 'idle', at: 0, message: '' };

export function syncStatus() {
  return { ...status };
}

function setStatus(s, message = '') {
  status = { state: s, at: Date.now(), message };
  // 让「我的」页能即时刷新状态文字
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try { window.dispatchEvent(new CustomEvent('cet:sync-status')); } catch (e) { /* ignore */ }
  }
}

async function push(endpoint, headers, store) {
  try {
    const t = timed(PUSH_TIMEOUT);
    const res = await fetch(endpoint, {
      method: 'PUT',
      headers,
      signal: t.signal,
      body: JSON.stringify(store.state()),
    });
    t.clear();
    if (res.ok) { setStatus('ok', '已同步'); return true; }
    if (res.status === 401) { setStatus('auth', '登录已过期，请重新登录'); return false; }
    setStatus('fail', `同步失败（${res.status}）`);
    return false;
  } catch (e) {
    setStatus('fail', '同步失败（网络中断或超时）');
    return false;
  }
}

export async function initSync(store) {
  const cfg = window.__SYNC__;
  if (!cfg || !cfg.url) { setStatus('off', '未配置同步服务'); return () => {}; }

  const token = auth.token();
  if (!token) { setStatus('off', '未登录，进度仅存本机'); return () => {}; }

  const endpoint = String(cfg.url).replace(/\/+$/, '') + '/state';
  const headers = { 'content-type': 'application/json', authorization: 'Bearer ' + token };

  // --- 启动时拉取远端，三态判定 ---
  setStatus('pulling', '正在读取云端进度…');
  let pull = 'fail';
  let remote = null;
  try {
    const t = timed(PULL_TIMEOUT);
    const res = await fetch(endpoint, { headers, signal: t.signal });
    t.clear();
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        pull = 'ok';
        remote = data;
      } else {
        pull = 'empty';
      }
    } else if (res.status === 401) {
      pull = 'auth';
    } else {
      pull = 'fail';
    }
  } catch (e) {
    pull = 'fail';
  }

  let canPush = false;

  if (pull === 'ok') {
    // 云端有数据 → **并集合并**，不是覆盖。两台设备各斩一批词时，两边都要保住。
    // merge.js 里按字段定规则：词状态按最后动作日期、斩词日期取较早、历史去重求并。
    const merged = mergeStates(store.state(), remote);
    store.hydrate(merged);
    canPush = true;

    // 并集比云端更全（本机有云端没有的词/记录）→ 回传一次，让云端也变成并集。
    // 服务端 PUT 也会再 merge 一遍，所以即使两台设备同时回传也不会互相吞掉。
    if (stateSig(merged) !== stateSig(remote)) {
      const ok = await push(endpoint, headers, store);
      setStatus(ok ? 'ok' : 'fail', ok ? '已合并云端与本机进度' : status.message);
    } else {
      setStatus('ok', '已载入云端进度');
    }
  } else if (pull === 'empty') {
    // 确认云端为空（这个账号第一次同步）→ 把本机进度推上去。
    // 否则用户不做任何操作的话，本地永远不会上传，另一台设备拉到的永远是空。
    canPush = true;
    const ok = await push(endpoint, headers, store);
    setStatus(ok ? 'ok' : 'fail', ok ? '已上传本机进度' : status.message);
  } else {
    // 拉取失败：绝不用状态未知的本机数据去覆盖云端。
    // 只提示，等用户刷新重试（boot 会重新走一遍这个流程）。
    canPush = false;
    setStatus(
      pull === 'auth' ? 'auth' : 'fail',
      pull === 'auth' ? '登录已过期，请重新登录' : '读取云端失败，本次不同步（进度已存本机）'
    );
  }

  // --- 之后：本地每次落盘，1.5s 防抖推到远端 ---
  let timer = null;
  const off = store.onPersist(() => {
    if (!canPush) return;
    clearTimeout(timer);
    timer = setTimeout(() => { push(endpoint, headers, store); }, 1500);
  });
  return off;
}
