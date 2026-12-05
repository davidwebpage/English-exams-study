// Pages Functions 入口：把 /api/* 的请求交给 _core.js 处理。
// [[path]] 是可选 catch-all，同时匹配 /api 与 /api/xxx/yyy。
// 前缀由 _core.js 的 apiPath() 统一剥离，这里不碰路径。

import { handleApi } from './_core.js';

export async function onRequest(context) {
  return handleApi(context.request, context.env);
}
