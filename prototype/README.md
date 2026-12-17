# 「文脉童行」产品原型

中国传统文化 + 成长陪伴小程序的**高保真可交互产品原型**（P0–P8 共 9 屏）。
纯静态多页 HTML/CSS/JS：**零依赖、零构建、零网络请求**，完全离线可用。

- 需求依据：`requirement.md` §4/§7（AC-01 ~ AC-30）
- 方案依据：`design.md`（D1~D10 关键决策、S1~S9 实施顺序）
- 评审入口：直接打开 `index.html`（P0 原型导航页）

## 1. 运行方式

**方式一：直接打开（file://）**

```bash
# 在文件管理器中双击 prototype/index.html，或
xdg-open prototype/index.html        # Linux
open prototype/index.html            # macOS
start prototype\index.html           # Windows
```

**方式二：任意静态服务器**

```bash
cd prototype
python3 -m http.server 8000
# 浏览器访问 http://localhost:8000/
```

两种方式均可完整运行。原型为 classic script + 内嵌数据（无 ES Module、无 fetch），
从选型上规避了 `file://` 下的 CORS 限制（design.md D1/D2）。

推荐浏览器：Chrome / Edge / Safari / Firefox 最新两个大版本；移动端可用 DevTools 设备模拟（375×812 基准）。

## 2. 页面清单（9 屏）

| 屏 | 文件 | 内容 | 备注 |
| --- | --- | --- | --- |
| P0 | `index.html` | 原型导航页：9 屏入口、演示控制、自查清单 | 非小程序内页面，评审专用 |
| P1 | `home.html` | 首页：今日文化卡、连续打卡条、快捷入口、横滑推荐 | TabBar 四页之一 |
| P2 | `discover.html` | 发现：五分类页内 Tab + 内容列表（诗词/成语/节气/节日/非遗） | TabBar 四页之一 |
| P3 | `detail.html` | 内容详情：正文、字词注释、听一听占位、随堂问答 | `?id=<contentId>` 区分条目 |
| P4 | `tasks.html` | 任务：进度环 + 三组任务复选卡 | TabBar 四页之一 |
| P5 | `tasks.html`（内嵌弹层） | 打卡确认 + 印章入账动效 | 无独立文件，勾选任务触发 |
| P6 | `growth.html` | 成长档案：孩子档案头、本周统计、成长时间轴 | TabBar 四页之一 |
| P7 | `badges.html` | 徽章墙：10 枚徽章（含已解锁/未解锁）+ 详情弹层 | 次级页，从成长进入 |
| P8 | `parent.html` | 家长中心：验证弹层、周报、任务管理、隐私设置 | 次级页，从成长进入 |

URL 参数契约：

- `detail.html?id=<contentId>&from=home|discover` —— 内容条目与返回来源；
- `?state=error` —— 任意页面追加此参数可演示「加载失败 + 重试」状态（重试会自动去掉该参数）；
- `detail.html?id=不存在` —— 演示「内容不存在」空态。

## 3. Mock 数据位置与结构

全部演示数据内嵌于 **`assets/js/data.js`**（`window.WP_DATA`），无任何网络请求：

| 数据 | 数量 | 说明 |
| --- | --- | --- |
| `WP_DATA.contents` | 17 条 | 诗词 4 / 成语 3 / 节气 4 / 节日 3 / 非遗 3，每条含正文、注释、问答 |
| `WP_DATA.tasks` | 6 条 | 学习 2 / 习惯 2 / 亲子协作 2 |
| `WP_DATA.badges` | 10 枚 | 默认已解锁 3 枚 + 条件解锁 7 枚 |
| `WP_DATA.timeline` | 8 条 | 成长时间轴基线记录 |
| `WP_DATA.todayPick` / `recommended` | — | 首页今日推荐与横滑卡 |
| `WP_DATA.defaultState` | — | 演示存档初始值（重置即恢复） |
| `WP_DATA.demoToday` | `2026-12-16` | **固定演示日期**：打卡/周报/时间轴均相对它计算，验收结果不随真实日期漂移 |

内容素材均为公版（李白、骆宾王、李绅、王之涣诗文；出自《韩非子》《战国策》的成语）或自撰
（节气/节日公共知识短文、非遗介绍、全部问答题目），无当代版权作品正文，无任何占位文案残留。

运行期用户数据（打卡、徽章、自定义任务等）保存于 **localStorage 单键**：
`wpdemo.state.v1`（schema 见 design.md §6.1）。localStorage 不可用（如无痕模式受限）时
自动降级为内存存档，并在 P0 显示提示条。

## 4. 重置演示数据

两种方式（AC-09）：

1. **P0 导航页**：打开 `index.html` → 「演示控制」→ 点击**重置演示数据**按钮；
2. **开发者工具**：在 Application/Storage 面板删除键 `wpdemo.state.v1` 后刷新任意页面。

重置后：连续打卡恢复 3 天、徽章恢复默认已解锁 3 枚、时间轴恢复 8 条基线、任务全部未勾选、
自定义任务清空、家长下架状态清空。

## 5. 交互与状态演示点

| 演示点 | 操作 |
| --- | --- |
| 主链路（AC-02） | 首页今日卡 → 答对详情页问答 → 任务页勾选 → 弹层「确认打卡」 → 印章入账+可能解锁徽章 → 成长页看新记录 → 家长中心看周报 |
| 加载骨架（600ms） | 每次进入 P1/P2/P3/P4/P6/P7/P8 即演示 |
| 错误 + 重试 | 任意页面 URL 追加 `?state=error`（P0 有快捷入口） |
| 空态 | 任务页：在家长中心下架全部任务；成长页：时间轴切到「印章」筛选；详情页：无效 `?id=`；家长中心：自定义任务为空 |
| 徽章解锁 | 在任务页勾选一条**亲子协作**任务并确认 → 解锁「亲子同行」（初始可达成） |
| 持久化（AC-06） | 打卡后刷新页面，进度环/连续天数不变（localStorage） |
| 减弱动效（AC-16） | 系统开启「减弱动态效果」后，印章动效被跳过、结果一致 |
| 200% 缩放（AC-17） | 浏览器缩放 200% 无文字截断、无按钮丢失（≥768px 画布模式除外） |
| 家长验证（AC-25） | 家长中心 → 打开家长验证 → 输入 43 → 进入；弹层内含「不构成任何安全防护」声明 |

## 6. 无障碍（WCAG 2.1 AA 对齐）

- 语义化结构与 `lang="zh-CN"`；每页唯一 `h1`，层级不跳级；
- 全键盘可操作：跳转链接（Tab 首个）、TabBar 为导航语义（`aria-current="page"`），
  分类/筛选为页内 `tablist`（方向键切换），弹层焦点圈闭 + Esc 关闭 + 焦点归还；
- 对/错、打卡结果经 `aria-live="polite"` 播报；状态不单靠颜色（颜色 + 图标 + 文字三重编码）；
- 焦点环全局可见（`:focus-visible`，不用 `outline: none`）；
- 正文对比度 ≥ 4.5:1（令牌预计算，见 design.md §7.5）；触控目标 ≥ 44×44 CSS px；
- 全部动效包在 `@media (prefers-reduced-motion: no-preference)` 内；
- 原型未使用任何 `<img>`（图形全部为内联装饰 SVG，`aria-hidden="true"`，语义由相邻文字承担）。

## 7. 技术形态（给后续原生化开发）

- classic `<script>` + 单一全局命名空间 `WP`（无构建、无模块、无依赖）；
- 设计令牌集中在 `assets/css/tokens.css`（换品牌色只改这一个文件）；
- 原型 → 微信小程序映射关系见 design.md §9.4；
- 运行时 API 契约（`WP.store / WP.dialog / WP.toast / WP.announce / WP.tabs / …`）见 design.md §9.2。

## 8. 已知边界

- 不连接任何真实后端；「网络行为」全部为本地模拟；
- 家长验证、听一听音频、隐私入口均为界面示意，弹层与页面内已附声明文案；
- 次级页返回后回到顶部（多页文档模型的定型选型，见 app.js 头部注释）；
- 无深色模式、无多语言（需求非目标）。
