// 进度合并：多设备取并集，而不是「后写赢」。
//
// 为什么需要：每台设备本地是一份完整快照，同步时如果直接覆盖，谁的快照新就吞掉对方的。
// 实际使用里两台设备各斩一批词是常态，覆盖必然丢数据。这里按字段做并集：
//
//   statuses        按「最后动作日期」判定，同日再按等级（mastered > learning > new）
//   cleared         「恢复未学」的时间戳；晚于对方的斩词日期才算数，否则视为没撤销
//   slashLog        同一词取**较早**的日期（词第一次被斩的那天，日历统计用）
//   slashArt        取任一侧的出处文章
//   history         按 articleId + readAt 去重，时间倒序，保留 400 条
//   learnedArticles 任一为 true 即 true
//   settings        本机优先（无时间戳可比较，各设备偏好不同，不互相覆盖）
//
// 这份实现服务端（functions/api/_core.js）和浏览器（src/sync.js）共用，
// 保证两边算出来的并集一致。

const RANK = { new: 0, learning: 1, mastered: 2 };
const rankOf = (s) => RANK[s] ?? 0;

// 某台设备对这个词的最后动作时间（斩词日或撤销日，取较晚）
function lastAction(snap, id) {
  const slash = (snap.slashLog && snap.slashLog[id]) || '';
  const cleared = (snap.cleared && snap.cleared[id]) || '';
  return slash > cleared ? slash : cleared;
}

export function mergeStates(a, b) {
  const A = a && typeof a === 'object' ? a : {};
  const B = b && typeof b === 'object' ? b : {};

  const out = { ...A };

  // --- statuses + cleared ---
  const ids = new Set([
    ...Object.keys(A.statuses || {}),
    ...Object.keys(B.statuses || {}),
    ...Object.keys(A.cleared || {}),
    ...Object.keys(B.cleared || {}),
  ]);

  const statuses = {};
  const cleared = {};
  for (const id of ids) {
    const sa = (A.statuses || {})[id];
    const sb = (B.statuses || {})[id];
    const la = lastAction(A, id);
    const lb = lastAction(B, id);

    let winner;
    if (la && lb && la !== lb) winner = la > lb ? 'a' : 'b';
    else if (la && !lb) winner = 'a';
    else if (!la && lb) winner = 'b';
    else winner = rankOf(sa) >= rankOf(sb) ? 'a' : 'b';   // 时间不可比：保留等级高的

    const s = winner === 'a' ? sa : sb;
    if (s && s !== 'new') statuses[id] = s;
  }
  // 撤销标记只在最终状态为「未学」时保留；否则说明后来又被斩了，标记过期
  for (const id of ids) {
    if (statuses[id]) continue;
    const ca = (A.cleared || {})[id] || '';
    const cb = (B.cleared || {})[id] || '';
    const c = ca > cb ? ca : cb;
    if (c) cleared[id] = c;
  }

  // --- slashLog / slashArt：只跟随真正处于 mastered 的词 ---
  const slashLog = {};
  const slashArt = {};
  for (const [id, s] of Object.entries(statuses)) {
    if (s !== 'mastered') continue;
    const da = (A.slashLog || {})[id];
    const db = (B.slashLog || {})[id];
    if (da || db) slashLog[id] = (!da || (db && db < da)) ? db : da;   // 取较早
    const aa = (A.slashArt || {})[id];
    const ab = (B.slashArt || {})[id];
    if (aa !== undefined) slashArt[id] = aa;
    else if (ab !== undefined) slashArt[id] = ab;
  }

  // --- history：去重 + 时间倒序 + 截断 ---
  const seen = new Set();
  const history = [];
  const addH = (h) => {
    if (!h || typeof h !== 'object') return;
    const k = `${h.articleId}|${h.readAt}`;
    if (seen.has(k)) return;
    seen.add(k);
    history.push(h);
  };
  (A.history || []).forEach(addH);
  (B.history || []).forEach(addH);
  history.sort((x, y) => (y.readAt || 0) - (x.readAt || 0));

  // --- learnedArticles：并集 ---
  const learnedArticles = {};
  for (const k of Object.keys(A.learnedArticles || {})) learnedArticles[k] = true;
  for (const k of Object.keys(B.learnedArticles || {})) learnedArticles[k] = true;

  // --- settings：本机优先，缺的字段用对方补 ---
  const settings = { ...(B.settings || {}), ...(A.settings || {}) };

  out.statuses = statuses;
  out.cleared = cleared;
  out.slashLog = slashLog;
  out.slashArt = slashArt;
  out.history = history.slice(0, 400);
  out.learnedArticles = learnedArticles;
  out.settings = settings;
  if (B.seeded) out.seeded = true;
  if (B.purgedCommon) out.purgedCommon = true;
  return out;
}

// 粗略指纹：用来判断并集结果是否比某一侧更全，决定要不要回传云端
export function stateSig(s) {
  const S = s && typeof s === 'object' ? s : {};
  return [
    Object.keys(S.statuses || {}).length,
    Object.keys(S.slashLog || {}).length,
    (S.history || []).length,
    Object.keys(S.learnedArticles || {}).length,
  ].join('/');
}
