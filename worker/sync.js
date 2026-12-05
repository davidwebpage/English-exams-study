// 已归档：线上接口迁移到 Pages Functions（functions/api/*），与页面同源。
//
// 原因：页面在 xxx.pages.dev，接口原先在 xxx.workers.dev。workers.dev 这个域在国内
// DNS 层被投毒——阿里 DNS 返回 202.160.129.37、腾讯返回 199.59.149.210、114 返回
// 162.125.32.2，三个假 IP 且互不相同，真实记录只可能有一个。手机端拿假 IP 握手挂起，
// 12 秒后前端 AbortController 掐断，报「连接超时，请检查网络」。
//
// 此文件保留独立部署 Worker 的能力（wrangler.toml 仍指向它），逻辑复用 _core.js，
// 避免两份实现漂移。切回 Worker 只需把 index.html 的 __SYNC__.url 改回 workers.dev 地址。

import { handleApi } from '../functions/api/_core.js';

export default {
  fetch(request, env) {
    return handleApi(request, env);
  },
};
