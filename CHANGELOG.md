# 更新日志

本项目所有值得记录的变更都在这里。格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

> **说明**：0.1.0 – 0.5.0 是首次提交到 GitHub（commit `45319c8`，2026-10-26 21:53）之前的开发阶段，
> 在 git 上合并为一个初始提交；这里按功能阶段拆开记录，便于回溯"当时的想法是什么"。
> 0.6.0 起每一次功能迭代都有独立的 commit。

---

## [0.12.0] — 2026-12-06

生词比例改成**只统计实词**，筛选改成**双把手区间**。

### 算法变更

旧定义：`（可学且未掌握的词）/ 全文词数`，而 `the / of / to / that / which / and` 这些词都在 `words.json` 里、有 id、被当作「可学词」，于是全部算进生词。结果是 60 篇文章挤在 81%–95%，滑块形同虚设。

新定义：分子**排除虚词**（`t.isBasic`，含冠词、介词、连词、代词、系动词），**分母仍然是全文词数**——按用户要求，虚词的总次数照样计入。

改完后 60 篇分布：**41.8%–64.6%**，中位约 53%，滑块终于能筛出东西。

### 界面变更

- 「全部篇目」顶部滑块由单把手（只能设上限）改为**双把手区间**：一条轨道两个圆点，可分别拖下限和上限，标签实时显示 `生词比例 45%–70%`。
- 两个把手互相夹住（下限不会越过上限，反之亦然）。
- 设置存 `ratioMin` / `ratioMax`，同时写回 `ratio` 兼容旧字段。默认 `5%–100%`（显示全部），旧用户沿用原上限。
- 区间内没有文章时，提示改为「没有生词比例落在 X%–Y% 的文章，以下是最接近的两篇，可拖动滑块扩大区间」。

### 新增 10 篇文章（a51–a60）

为配合新口径重写，句式压缩（短句、少从句、去冗余虚词），题材全部为新领域。

| id | 编号 | 词数 | 生词% | 标题 |
|---|---|---|---|---|
| a51 | 51 | 175 | **64.6%** | The Cost of the Commute |
| a52 | 52 | 201 | **62.7%** | The Price of Cheap |
| a53 | 53 | 235 | **61.7%** | The Value of a Neighbour |
| a58 | 58 | 256 | **60.2%** | Who Gets the Scarce Thing |
| a59 | 59 | 228 | **61.4%** | Decline Without an Announcement |
| a54 | 54 | 216 | 51.9% | How Words Are Kept |
| a55 | 55 | 248 | 55.2% | What Makes Work Decent |
| a60 | 60 | 241 | 54.4% | What a Curriculum Leaves Out |
| a57 | 57 | 247 | 54.3% | Nearly True |
| a56 | 56 | 172 | 74.4% | When Trust Runs Out |

**5 篇 >60% 已达成**（a51/a52/a53/a58/a59）。**80% 一档未达成**：新口径下要做到 80%，虚词必须压到 20% 以下，散文体会退化成电报体（「Courts rule. Rulings unbind.」那种），不再适合「在语境中阅读」。当前可读上限实测约 74%（a56）。若确认要 80%，需改写成要点式短句体，属独立决定。

### 校验

- `check_articles.py` 全库 60 篇超纲率 **最高 2.6%，全部 ≤3% 通过**。
- Playwright 实测新口径比例、双把手拖动与区间筛选（45%–50% → 3 篇）均正确。

---

## [0.11.0] — 2026-12-06

语料从 50 篇扩到 60 篇，新增 10 篇（a51–a60），全部来自新题材，选词偏向词频 41–140 的中低频段，也就是「大概率还没斩过」的那部分。

### 新增篇目

| id | 编号 | 标题 | 主题 | 词数 | 独立生词 |
|---|---|---|---|---|---|
| a51 | 第 51 篇 | The Cost of the Commute | 通勤与城市生活 | 289 | 164 |
| a52 | 第 52 篇 | The Price of Cheap | 消费与浪费 | 315 | 158 |
| a53 | 第 53 篇 | The Value of a Neighbour | 社区与公共空间 | 295 | 164 |
| a54 | 第 54 篇 | How Words Are Kept | 语言与记忆 | 263 | 125 |
| a55 | 第 55 篇 | What Makes Work Decent | 就业与收入 | 301 | 168 |
| a56 | 第 56 篇 | When Trust Runs Out | 制度与信任 | 293 | 150 |
| a57 | 第 57 篇 | Nearly True | 信息与判断 | 354 | 164 |
| a58 | 第 58 篇 | Who Gets the Scarce Thing | 资源与分配 | 342 | 168 |
| a59 | 第 59 篇 | Decline Without an Announcement | 城市与产业衰退 | 315 | 157 |
| a60 | 第 60 篇 | What a Curriculum Leaves Out | 教育与选择 | 328 | 166 |

### 选词与校验

- 用词优先取 `wordfreq` 41–140 段（六级中低频），避开用户已斩的 806 个高频词，使「未掌握」命中率更高。
- 全部 60 篇跑 `check_articles.py`：**超纲率最高 2.6%，全部 ≤3% 通过**。新增 10 篇超纲 0–9 个词。
- 前端「生词比例」实测（游客口径 = 全未掌握）：全部 60 篇 81%–95.3%，新增 10 篇 81%–87%。

### 关于「生词 60% / 80%」的口径说明

列表里的「生词 X%」= `learnable 且未掌握的词 / 全文词数`，而 `the` / `of` / `to` / `that` 这些词**也在 `words.json` 里，有 id，被算作 learnable**。真正不计入的只有 `a` / `an` / `is` / `are` / `was` / `were` / `been` 这一小撮。

结果是这个比例的**物理下限约 82%**：任何正常英文文章都会落在 82–95%。现有 50 篇实测 86.9%–95.3%（中位 91.3%），所以「60% 档」在现有算法下无法做出来 —— 不是没写够，是分母里必然有 8%–18% 的虚词。

本次交付按字面执行：10 篇全部 >80%（因而也全部 >60%）。真正的难度梯度体现在**独立生词数量**（125–168 个）与**词频段**，而不是那个百分比。

若确实要百分比落在 60% 一档，需要改算法（把 `isBasic` 的艺术词从句分子/分母里剔除），届时全站数字会整体下移约 35 个百分点，属独立改动，未在此次实施。

---

## [0.10.1] — 2026-12-06

阅读页「已学习」按钮改成复选框样式。

### 变更

- 原来的实心按钮（`已学习` / `✓ 已学习 · 撤销`）换成**方框 + 文字**：未标记是空框，点一下方框打勾并变主题色，再点取消。状态用 `aria-checked` 表达，不靠改文案。
- 新增样式 `.learnchk` / `.lc-tick`：方框 17×17、圆角 4px，勾是内联 SVG（`stroke-width 2.2`），用 `opacity` 显隐，不做 DOM 替换。
- 文案固定为「已学习」不再切换，避免按钮宽度在两态之间跳动。

### 不变

点击仍然调用 `store.markArticleLearned()` / `unmarkArticleLearned()`，写入 `learnedArticles`，参与多设备并集；历史快照回放（`snapshot`）下依旧不显示这个按钮。

### 验证

Playwright 实测三态：

| 操作 | aria-checked | 勾的透明度 | 方框底色 |
|---|---|---|---|
| 初始 | false | 0 | 白 |
| 点击 | true | 1 | `rgb(15,118,110)` 主题色 |
| 再点 | false | 0 | 白 |

落盘确认 `learnedArticles: { a1: true }`。

---

## [0.10.0] — 2026-12-06

多设备同步从「后写赢」改为**并集合并**。两台设备各斩一批词，登录后两边都在，谁也不会吞掉谁。

### 为什么改

0.9.1 只解决了「拉取失败误覆盖」，但正常路径仍是 `PUT` 整块覆盖：设备 B 拿着 100 词的快照上传，就把设备 A 已上传的 800 词冲成 100。一人两台设备交替使用是常态，覆盖必然丢数据。

### 合并规则（`src/merge.js`）

| 字段 | 规则 |
|---|---|
| `statuses` | 按**最后动作日期**（斩词日 / 撤销日取较晚）判定胜负；日期不可比时取等级高的（mastered > learning > new） |
| `cleared` | 新增。「恢复未学」写日期戳；晚于对方斩词日期才生效，否则视为没撤销 |
| `slashLog` | 同一词取**较早**的日期（第一次斩的那天，日历统计用） |
| `slashArt` | 取任一侧的出处文章 |
| `history` | 按 `articleId + readAt` 去重，时间倒序，保留 400 条 |
| `learnedArticles` | 任一为 true 即 true |
| `settings` | 本机优先（各设备偏好不同，无时间戳可比较，不互相覆盖） |

### 变更

- **新增 `src/merge.js`**：`mergeStates(a, b)` + `stateSig(s)`。服务端与浏览器**共用同一份**，保证两边算出来的并集一致（`_core.js` 里 `import ... from '../../src/merge.js'`）。
- **服务端 `PUT /state` 不再直接覆盖**：读出云端旧值 → `mergeStates(本机, 云端旧值)` → 写回。即使两台设备几乎同时上传，也不会互相吞掉。响应增加 `merged / statuses / slashes` 便于核对。
- **前端启动同步**：拉取成功 → `mergeStates(本机, 云端)` → hydrate；若并集比云端更全则自动回传一次。
- **`store.js` 新增 `cleared` 字段**：`setStatus` 在状态转 `new` 时写 `today()`，转其他状态时删除。保证「恢复未学」在并集里不被对方的旧斩词记录翻回来。
- **401 的按钮改为「重新登录」**：此前只给「重试」，而重试只是刷新页面、token 依旧是过期的那个，永远好不了。现在点它会清本地会话再回登录页；本地进度存在 `cet.study.v1:<用户名>`，登录后原样读回再并集，不会丢。

### 验证

并集规则单测 17 条全过（撤销/反撤销、日期取早、history 去重、settings 本机优先、空快照、幂等）。

服务端（wrangler workerd 实跑）：
```
设备A PUT 斩{1,2,3}@12-01  → merged statuses=3
设备B PUT 斩{3,4,5}@12-05, 撤销1@12-06 → merged statuses=4
读回：statuses={2,3,4,5} mastered，slashLog[3]=2026-12-01（取较早），
      cleared={1:2026-12-06}，history 2 条，learnedArticles 并集
```

前端（Playwright，模拟本机只有词 6、云端有 2/3/4/5）：
```
页面显示已斩 5（2,3,4,5,6），settings.ratio 保留本机 0.9
回读云端确认已吸收词 6 → 双向并集成立
```

### 兼容

老快照没有 `cleared` 字段，`mergeStates` 里按空对象处理，不影响既有数据。`session` 过期（30 天 TTL）必须重新登录换 token，这一点无法绕过。

---

## [0.9.1] — 2026-12-06

修「换设备登录后进度没同步」。根因在 `src/sync.js` 的失败处理，不是服务端。

### 根因

旧的 `initSync` 用「拉取没返回数据」直接推断「云端为空」：

```js
if (!remoteHasData) { /* 把本机进度 PUT 上去 */ }
```

而拉取超时只有 **3 秒**，`catch` 里静默吞掉异常。进度快照约 400KB，手机 4G 下 3 秒经常不够 → 超时进 catch → `remoteHasData` 仍是 `false` → 于是新设备上的**空进度把云端真实进度覆盖掉**。之后两台设备读到的都是空，表现就是「没同步」。

`401`（会话过期）走的是同一条路径：`res.ok` 为假 → 同样被当成「云端为空」。

### 修复

- 拉取超时 3s → **12s**，与登录请求一致。
- 拉取结果改三态 `ok` / `empty` / `fail`：**只有确认 `empty`（HTTP 200 且返回 `{}`）才允许推送**；`fail`（超时、5xx）与 `auth`（401）一律不推。
- `401` 单独识别，提示「登录已过期，请重新登录」，不再混进"网络失败"。
- 推送结果也纳入状态机，失败不再静默。

### 新增

- **`syncStatus()`**：暴露 `idle / pulling / ok / fail / auth / off` 六态、时间戳与文案。
- **「我的」页资料卡加同步状态行**：成功显示「☁ 云端已同步 · HH:MM」；失败显示红色警示条 + 「重试」按钮（点击重载，重新走一遍拉取）。
- `styles.css` 新增 `.msync` / `.msync.bad` / `.msync-retry`。

### 验证（Playwright + workerd 本地运行时）

| 场景 | 页面显示已斩 | PUT 次数 | 云端剩余词数 |
|---|---|---|---|
| 全新设备（独立 localStorage）登录，云端有 600 词 | **600** ✅ | 0 | 600 |
| GET 网络中断（旧逻辑必然覆盖） | 0（本机确实为空） | **0**（旧逻辑为 1） | **600，未破坏** |
| GET 返回 401 | 0 | **0** | 600，未破坏 |

失败场景同时验证了红色提示与重试按钮正确出现。

### 已知行为（不是 bug）

KV 是最终一致存储，写入传播到全球节点最长约 60 秒。**斩完立刻切到另一台设备，可能读到旧数据**，等十几秒下拉刷新即可。同步状态行显示的时间戳可用于判断这次是否真的拉取过。

### 补救已被覆盖的数据

旧逻辑若已把某台设备的空进度推上去，云端那份就没了，无法从服务端恢复。只要**还有一台设备本地保留着完整进度**：在那台设备上打开页面（`__BUILD__` ≥ 20261206-02），它会读到云端为空 → 自动把本机进度推回去 → 其他设备再登录即可拿到。

---

## [0.9.0] — 2026-12-06

接口从独立 Worker 搬到 Pages Functions，与页面同源。修的是「手机端登录一直报连接超时」——根因不在代码，在 `workers.dev` 这个域名。

### 根因

`*.workers.dev` 在国内 **DNS 层被投毒**。同一个域名用三家公共 DNS 解析，得到三个互不相同、且都不是 Cloudflare 的 IP：

| DNS | 解析结果 | 归属 |
|---|---|---|
| 阿里 223.5.5.5 | `202.160.129.37` | Twitter 亚太（新加坡） |
| 腾讯 119.29.29.29 | `199.59.149.210` | 非 Cloudflare |
| 114.114.114.114 | `162.125.32.2` | Dropbox 网段 |
| 对照：`english-7xa.pages.dev` | `172.66.46.248` / `172.66.45.8` | ✅ 真实 Cloudflare |

真实记录只可能有一个，三家各给一个假 IP 是投毒的确定性特征，不是解析抖动。手机拿到假 IP 后 TCP 握手无人应答，请求挂起到 12 秒上限，被前端 `AbortController` 掐断，于是抛出「连接超时，请检查网络」。

这也解释了为什么**页面能打开、只有登录挂掉**（`pages.dev` 解析干净），以及「之前能用」——投毒按域名批次下发，`workers.dev` 是 10 月底之后才进的名单，同时运营商 LocalDNS 可能还缓存着旧的真实记录。

### 变更

- **新增 `functions/api/_core.js`**：全部接口逻辑（注册/登录/登出/改密/改名/`/me`/`/profile`/`/state`），唯一一份实现。
- **新增 `functions/api/[[path]].js`**：Pages Functions 入口，把 `/api/*` 交给 `_core.js`。`[[path]]` 同时匹配 `/api` 与 `/api/a/b`。
- **`worker/sync.js` 缩为薄壳**：`import { handleApi }` 后直接透传，保留独立部署 Worker 的备用能力，避免两份实现漂移。
- **`index.html`**：`__SYNC__.url` 从 `https://english-study-sync.davidrushgo.workers.dev/` 改为同源相对路径 `/api`；版本号 `20261026-14` → `20261206-01`。

### 修复

- 路径剥离统一由 `_core.js` 的 `apiPath()` 处理（`/api` → `/`，`/api/auth/login` → `/auth/login`），Pages 与 Worker 两种挂载点共用一套代码。
- KV 未绑定时不再抛无信息的 500，返回「服务端未绑定 KV（Pages 项目设置里需要为 functions 添加 STATE 绑定）」，把部署漏项变成自解释错误。

### 附带收益

- **不再有跨域预检**：请求同源，`OPTIONS` 预检彻底消失，每次登录少一个 RTT。CORS 头仍保留，仅为 Worker 备用部署兼容。
- **少一层 DNS 依赖**：只依赖 `pages.dev`，而这个域是通的。

### 部署（一次性手动步骤）

代码 push 后 Cloudflare Pages 会自动构建，但 **KV 绑定必须在控制台加一次**，否则接口全 500：

1. Dashboard → Workers & Pages → 选 Pages 项目 `english`（域名 `english-7xa`）
2. **Settings → Functions → KV namespace bindings → Add binding**
3. **Variable name 必须正好是 `STATE`**（大写，代码写死），Value 选原先 Worker 用的那个 namespace（即 `english`）
4. 保存后重新触发一次部署（或等下一次 push）

KV 数据无需迁移：账号、进度、会话都在同一个 namespace 里，键名格式没变，老 token 继续有效。

### 回滚

把 `index.html` 的 `__SYNC__.url` 改回 `https://english-study-sync.davidrushgo.workers.dev/` 即可，Worker 侧代码由薄壳指向同一份 `_core.js`。

### 验证

- 本地 28 条断言全过：路径剥离、注册/重复注册/字段校验、登录/错密码/不存在、`/me` 鉴权与伪造 token、`/state` 读写回读、`/profile`、改密后新密码可登录、改名后进度跟随迁移、登出后 token 失效、未知路径 404、`OPTIONS` 204、KV 未绑定的 500 提示。
- 线上：`https://english-7xa.pages.dev/api` 应返回 `{"service":"cet-study-sync","via":"pages-functions","ok":true}`。

---

## [0.8.0] — 2026-10-26

用户资料上云。昵称和头像色不再只存在本机，换设备登录也能带走。

### 新增

- **`PUT /profile` 接口**：把昵称、头像色写进 `user:<用户名>` 记录的 `profile` 字段；`GET /me` 改为返回 `{ user, profile }`。
- **编辑资料页新增「昵称」**：昵称是显示名，可留空（留空则显示用户名）。它和「用户名」是两回事——用户名用于登录、且决定进度存储键，改名会连带迁移数据。
- **资料卡显示昵称**：有昵称显示昵称，没有则回落到用户名；头像首字母也跟着用昵称首字。

### 变更

- 头像色从 `cet.session.v2` 的本地字段移到服务端 `profile.color`。
- `auth.js` 新增 `profile()`（读本地缓存）、`loadProfile()`（启动时拉取）、`saveProfile()`（写回服务端）；原来的同步 `setProfile()` 移除。
- `main.js` 在首屏渲染后用 `loadProfile()` 后台补齐资料，拿到再重绘一次，**不阻塞首屏**。

### 兼容性

- 新前端 + 旧 Worker 不会崩：旧 Worker 的 `/me` 只返回 `{ user }`，`loadProfile()` 拿不到 `profile` 时沿用缓存，只是昵称功能不生效。所以可以先发布前端、再部署 Worker。

---

## [0.7.0] — 2026-10-26

真账号体系。这一版把「本地假账号」换成 Cloudflare Worker 认证，进度首次做到按账号隔离。

### 新增

- **Worker 账号接口**：`POST /auth/register`、`/auth/login`、`/auth/logout`、`/auth/password`、`/auth/rename`，配合 `GET /state`、`PUT /state`（Bearer token 鉴权）。
- **进度按账号隔离**：localStorage 键从全局 `cet.study.v1` 改为 `cet.study.v1:<用户名>`，未登录用 `cet.study.v1:guest`。
- **旧进度一次性迁移**：改版前存在全局键里的进度，会被**第一个登录的账号**自动接管并删除旧键，之后的账号一律是干净的 0。
- **会话机制**：登录后只在本机保存 `{user, token}`（`cet.session.v2`），token 有效期 30 天。

### 变更

- **`auth.js` 重写**：不再在本地保存密码或密码哈希，改为调用 Worker 接口；新增 `scope()` 作为进度命名空间。
- **`store.js`**：`init(scope)` 接收命名空间；新增 `switchScope()`；`blankState()` 里 `seeded` 默认为 `true`。
- **`sync.js`**：改用 Bearer token 请求 `/state`；**游客完全不联网**。
- **登录/注册/登出/改名后整页重载**，确保切换命名空间时状态干净。
- 密码存放位置：Cloudflare KV 的 `user:<用户名>`，加盐 SHA-256。浏览器端不再持有任何密码材料。

### 移除

- **不再自动灌百词斩种子**：`data/mastered.json` 里的 48 个词不再自动置为「已斩」。未登录与新注册账号一律从 0 开始。
- 本地账号表 `cet.users.v1`、旧会话 `cet.session.v1` 不再使用。

### 修复

- 修复「登录与否跟进度无关」的架构问题——旧实现的 `auth.authed()` 只控制界面显示，没有参与决定显示谁的进度。

### 验证

- Worker 已部署。接口实测：注册 200 / 重复注册 409 / 错密码 401 / 无 token 401 / 两个账号进度互相隔离（各读到自己的 `{}`）/ 重新登录后数据仍在。
- 线上 UI 实测：注册后 `已斩 0`、进度键为 `cet.study.v1:<用户名>`、旧 token 字段已从 `__SYNC__` 移除、console 零错误。

---

## [0.6.0] — 2026-10-26

上线。从「本地能跑」到「手机随时能开」。

### 新增

- **Git 仓库与 GitHub 远端**：`davidwebpage/English-exams-study`（public）。
- **Cloudflare Pages 部署**：连 GitHub 自动部署，线上地址 `https://english-7xa.pages.dev`，每次 push 约 30 秒生效。
- **多设备同步**：Cloudflare Worker（`english-study-sync`）+ KV namespace（绑定名 `STATE`）。
- `.nojekyll`：确保 Pages 原样托管静态文件。

### 变更

- 远端仓库名从 `Engligh-exams-study` 更正为 `English-exams-study`（初次手误拼写）。
- Pages 项目名从 `engligh` 改为 `english`，重建后子域 `english` 已被占用，Cloudflare 自动分配 `english-7xa`。

### 修复

- **Worker 缺 CORS 与 OPTIONS 预检**：页面在 `pages.dev`、接口在 `workers.dev` 属跨域，请求带自定义头必然触发预检。原代码返回 405，导致同步**静默失败**（表面看是"没同步"，实际请求根本没发出去）。
- **首次开启同步不会上传**：远程为空时若用户不做任何操作，本地进度永远不会推上去。改为远程为空时自动首推一次。
- **网络不通时首屏白屏**：`boot()` 里 `await initSync` 会阻塞渲染，而国内直连 `workers.dev` 容易挂起。给所有同步请求加分级超时（3s / 5s / 8s）+ AbortController。
- `.gitignore` 补充 `__pycache__/`、`*.pyc`。

### 文档

- README 补充 Cloudflare Pages 部署步骤、KV 绑定注意事项、新版控制台路径（Workers & Pages 在「计算」下，KV 在「存储和数据库」下）。

---

## [0.5.0] — 2026-10-26

词形还原与释义补全，目标是"文章里点任何词都不出现「暂无释义」"。

### 新增

- **不规则变化表补全**：`taken / known / grown / heard / brought / led / eaten / spoken / shaken / worn / woven / written / rebuilt / crises / analyses` 等，并与 Python 校验脚本 `check_articles.IRREG` 对齐（此前 JS 侧缺 `caught / begun / fallen / sold`）。
- **比较级/最高级还原**：`-er / -est`，含 `y→i`（`busiest→busy`）与双写；**仅当目标词词性是 adj/adv 才认**，否则 `career` 会被误判成 `care` 的比较级。
- **更多派生规则**：`-ied→y`（`carried→carry`）、`-ves→f/fe`（`shelves→shelf`）、`ally→al`（`automatically→automatic`，顺序须在 `ly` 之后，否则误伤 `finally→final`）。
- **所有格剥离**：`'s` / `’s` 先去掉再查（`candidate's→candidate`）。
- `data/extra-words.json` 从 27 词扩到 **79 词**，补齐新东方词表跳过的常用实词（`parent / patient / pay / pass / perform / park / app / laptop / patience / migrant / mainstream / risky / warranty / supplier / workforce` 等），音标用 `eng_to_ipa` 自动补。

### 修复

- **浏览器缓存导致改动"看不见"**：ES module 的 URL 不带版本号，`serve.py` 只对 `.json` 设 no-store。改为所有响应 `Cache-Control: no-store`，并给 `index.html` 的资源加 `?v=` 版本号 + `window.__BUILD__`，「我的」页底部显示版本号，一眼确认是否旧缓存。
- 版本号在多处被改得不一致（`styles.css` 是 `-8`，`main.js` 是 `-7`），统一管理。

---

## [0.4.0] — 2026-10-26

斩词音效，来回迭代了四版。

### 变更

- **v1 合成「剑 + 闪电」**：四层 Web Audio 合成——刀风（噪声 bandpass 5400→680Hz）、金属锐响（三非谐 triangle）、闪电（噪声 highpass + 46Hz 方波抖动）、低频冲击（sine 130→46Hz）。出口加 `DynamicsCompressor` 防削波。
- **v2 纯剑斩**：去掉闪电层与低频砸击，改为破风（bandpass **Q 0.8**，Q 高了会变口哨）+ 刃口厚度 + 钢刃锐鸣（4 个非谐分音）+ 刃口瞬态。
- **v3 只留挥剑破风**：金属分音、爆点、低频全删，只剩空气噪声两层，起音改平滑（8ms 硬起音会带「咔」味）。
- **v4 改用真实采样**：用户提供的 mp3 裁成 `assets/sfx/sword.mp3`，用 `OfflineAudioContext` 解码、`AudioBufferSourceNode` 播放（可重叠，快斩不打架），素材未就绪时回退合成音。素材有声段只有 0.06–0.54s，播放截 `0.02–0.58s` 并末尾 5ms 淡出防爆音。

### 经验

- 挥砍声的关键是 **Q 值低 + 平滑起音 + 长尾巴**；堆金属分音只会变成"刀剑相击"，不是"挥剑"。

---

## [0.3.0] — 2026-10-26

斩词日历与「本篇横划线」。

### 新增

- **斩词日历**（「我的」一级界面）：每天一个「水杯」，水位按**当月斩得最多的那天**归一（那天满杯）；水面双层正弦波（`background-position-x` 循环动画，28px/19px 两个周期、方向相反），`prefers-reduced-motion` 时停止。
- **点日期看当日数量**：「10 月 26 日 · 斩了 7 个词」，默认选中今天；日期不加边框，选中只加粗字号。
- **可翻月** + 底部汇总「本月 N 个 · 打卡 D 天 · 连续 S 天」。
- **本篇横划线**：在这篇文章里斩掉的词带一条 1.5px 细横线（字色压灰、线不遮字母），且**永久保留**——刷新、重进本篇都还在；同一个词出现在别的文章里则没有标记。数据记在 `slashArt`（词 → 来源文章）。
- 未登录也能看日历（数据本就在本地，不该被登录拦住）。

### 变更

- 日历格子从正方形（≈45px）压到 `height:29px`，整块高度 360 → **288px**。
- 日期移到格子顶部并固定深灰，避免白字阈值把水线穿过数字时切成两半。

### 修复

- **统计恒为 0**：`store.setStatus` 先赋值再判断 `!== 'mastered'`，条件永远为假，`slashedByDay` 从未累加。改为以 `slashLog = {词id: 'YYYY-MM-DD'}` 为唯一真源，`slashByDay()` 聚合。
- **时区偏移**：`today()` 原用 `toISOString()`（UTC），中国时区凌晨斩词会记到前一天。改为本地日期计算。
- 给空水杯加 class `empty` 撞上全局 `.empty` 样式（40px padding），格子被撑到 96px、日历 623px 高。改名 `dry` 解决。

---

## [0.2.0] — 2026-10-26

阅读体验修正 + 词库重建。

### 新增

- **篇目固定编号**：`articles.json` 每篇写入 `no` 字段，列表、阅读页、听读、学习记录显示同一个「第 N 篇」，刷新换入口都不变。
- **「不熟，加回」**：已斩词在浮卡里有琥珀色按钮，一点退回未学、重新出现下划线，可再斩一次。
- **已学习可撤销**：再点一次即撤销，可反复切换。

### 变更

- 全部篇目列表：学习状态改为左上角纯标签（`pointer-events: none`），右侧统计从胶囊改纯文字。
- 返回时回到进入时的那个列表（模块级 `lastListMode`），不再被默认模式拉回「当日推送」。
- 词库从 5518 扩到 **6325 词**：解析新东方四级/六级乱序版 PDF，合并 807 个缺失词（id 从 6001 起，原有 id 不变）。

### 移除

- **取消「常用词」层**：原 `common-words.json` 的 138 个词被强制写成「已斩」且不可斩，导致 `automated / applicants / oversight` 未学却显示已斩。文件清空并归档为 `common-words.retired.json`，`store.init` 加一次性迁移清掉 104001–104199 的孤儿状态。

### 修复

- `library.js` 的 `byAlphabet` 原用区分大小写的比较，`X-ray` 被排到词库第一个；改为小写比较。
- PDF 解析的两处错位：四级表序号行与单词行不等高，改用**注音列**当锚；六级表词与释义粘连（`delayvi.推迟`），按「找第一个 `.` 再回退 1–4 字母凑词性」切分。

---

## [0.1.0] — 2026-10-26

初版。基于 CET 全大纲的阅读式背单词工具。

### 新增

- **阅读**：「当日推送 / 全部篇目」两级结构，每天确定性随机一篇；文章内每个英文单词可点击看释义、音标、发音；对角滑动即可「斩」掉完全掌握的词（剑斩音效 + 粒子特效）；「中英对照」左右对照译文。
- **四层词汇分类**：大纲词（未斩划线、可斩）、变形词（映射回原形，同状态）、基础词（语法词恒已斩、日常基础词可斩）、超纲词（标注但不进斩词）。
- **词库**：状态分页（未学习 / 学习中 / 全部 / 已斩）、搜索、排序（顺序 / 倒序 / 乱序 / 重要程度）、卡片与横条两种展示；卡片正面即可发音。
- **听读**：整篇 TTS 朗读，当前句/当前词同步高亮，语速可调。
- **我的**：登录/注册、学习记录（保留"当时"掌握快照可回放续斩）、设置（生词比例、听读语速）。
- **数据**：`words.json`（6325 词，含音标与释义）、`articles.json`（50 篇 CET6 风格语料，每篇 310–430 词）、`wordfreq.json`（离线词频）、`basic-words.json`、`extra-words.json`。
- **发音双通道**：优先 `audio/<word>.mp3`（`edge-tts` 生成），缺失时回退浏览器内置语音。

### 基础设施

- 纯静态 ES module，`scripts/serve.py` 本地服务（默认 8321，局域网手机可访问）。
- `scripts/verify.mjs` 端到端断言脚本（Playwright），功能回归从 47 条一路累积到 72 条。
- 语料构建与校验：`build_words.py`、`build_articles.py`、`check_articles.py`（超纲率 ≤3%）、`build_corpus.py`（AI 批量扩库）。

---

## 版本号约定

- 改界面/交互/数据结构 → 第二位（0.**x**.0）
- 只修 bug / 只改文档 → 第三位（0.7.**x**）
- 同步更新 `index.html` 里的 `?v=` 与 `window.__BUILD__`
