# 设计规范

这份规范是“稳定出图”的下限保证。改模板、加主题或新增尺寸时，先读这里。

## 1. 画布与尺寸

| 格式 | 尺寸 | 典型用途 |
|---|---|---|
| `xiaohongshu` | 1080×1440（3:4） | 小红书、公众号正文配图 |
| `moments` | 1080×1920（9:16） | 朋友圈长图、Story、群竖图 |
| `square` | 1080×1080（1:1） | 群方图、头像式通知、二次分发 |
| `wide` | 1920×1080（16:9） | 横版海报、PPT/屏幕展示、产品家族 |

- 所有尺寸单位为 px。
- 当前只做线上图，暂不包含 CMYK、出血、300dpi 的印刷流程。
- 需要新增尺寸时：在 `render/render.mjs` 的 `FORMATS` 里加宽高，在 `templates/base.css` 加 `html[data-format="..."]` 的 `--canvas-w/h`，再补各模板对应的版式规则。

## 2. 安全边距与圆角

| 模板 | 3:4 / 9:16 内边距 | 1:1 内边距 | 大圆角 |
|---|---|---|---|
| `event` | 64px | 56px | 36px（1:1 为 28px） |
| `notice` | 64px | 56px | 不涉及 |
| `statement` | 72px | 56px | 圆形装饰 |

- 重要信息不要贴边；二维码、时间地点、标题都应在内边距以内。
- `family` 横版：左右 72px、上 52px、下 34px；标准版产品卡片圆角 26px，4 列 × 2 行最多 8 款；另有 `hero`（2 大 + 6 小）与 `lineup`（8 款一字排开）变体。
- 标题最多占 2 行（`event` / `notice`）、4 行（`statement`）或 1 行（`family`）；超长时由 `assets/fit.js` 自动缩小字号。
- 自动缩小只能防止“撑破”，不能保证信息精简。标题建议：`event` ≤ 18 字，`notice` ≤ 16 字，`statement` ≤ 34 字，`family` ≤ 20 字。

## 3. 字体

| 字体 | 用途 | 字重 |
|---|---|---|
| Noto Sans SC（思源黑体） | 正文、活动/通知标题、数字 | 400 / 500 / 700 / 900 |
| Noto Serif SC（思源宋体） | 金句/观点标题 | 600 / 700 |
| ZCOOL KuaiLe（站酷快乐体） | 序号、艺术字 | 400 |

- 字体文件在 `assets/fonts/`，由 `templates/base.css` 的 `@font-face` 加载。
- 中英混排时，`unicode-range` 会自动分到对应子集，缺字回退到系统字体。
- 三套字体均采用 SIL OFL 1.1，可商用。来源和授权见 `assets/fonts/README.md`。
- 不要为了临时效果把字体换回未确认商业授权的系统字体；需要新字体时先确认授权再放进 `assets/fonts/`。

## 4. 主题与颜色

主题只负责换色，不改版式。当前三套通用主题，另有一套收钱吧品牌主题：

### warm

| 变量 | 值 | 用途 |
|---|---|---|
| `--bg` | `#F4E9DA` | 画布底色 |
| `--ink` | `#241A12` | 主文字 |
| `--muted` | `#776759` | 次要文字（4.5:1 对比度） |
| `--accent` | `#D8512B` | 标签、强调底色 |
| `--accent-2` | `#F0B44C` | 渐变、辅助强调 |
| `--accent-3` | `#6E8B74` | 辅助色 |
| `--paper` | `#FFF9EF` | 二维码盒、卡片底 |
| `--line` | `rgba(36,26,18,.16)` | 分隔线 |

### cool

`--bg #E8F0EE`、`--ink #102A2E`、`--muted #587170`、`--accent #0F6B6B`、`--accent-2 #F2B35E`、`--accent-3 #9DBFB6`、`--paper #F8FCFA`。

### bold

`--bg #F3EFE4`、`--ink #111111`、`--muted #5A5A5A`、`--accent #FFD400`、`--accent-2 #FF5A36`、`--accent-3 #2F6BFF`、`--accent-strong #EF522E`、`--paper #FFFFFF`。

### shouqianba（品牌主题）

收钱吧公司品牌：黄 `#FFC106`、深蓝 `#071B37`。

`--bg #F4F1E8`、`--ink #071B37`、`--muted #576170`、`--accent #FFC106`、`--accent-2 #F7A900`、`--accent-3 #0E2A47`、`--paper #FFFFFF`。品牌资产与素材说明见 [brand-shouqianba.md](brand-shouqianba.md)。

### 加主题

1. 复制 `templates/themes/warm.css` 为新名字；
2. 改 `data-theme` 选择器和颜色变量；
3. 在内容里把 `theme` 改成新名字；
4. 用三种模板各看一次对比度和 QR 区域。

注意：`--accent` 多用于大面积底色，`--accent-strong` 多用于文字/装饰；高对比主题里两者可能不同。

新增或修改主题时，渲染器会自动按 WCAG 计算对比度：`ink/bg`、`muted/bg`、`muted/paper`、`ink/paper` 目标 ≥ 4.5:1；`on-accent/accent`、`accent-strong/bg`（大字号/装饰）目标 ≥ 3.0:1。不达标会进入警告，`--strict` 时按失败处理。

## 5. 模板结构

### event（活动/报名）

```text
topbar:  logo + brand / topnote
eyebrow: 小标签
title:   主标题
subtitle:副标题
hero:    图片或渐变色艺术字区（artWord）
meta:    时间 | 地点
footer:  二维码盒 + 标签
```

- 有 `photo` 用图片，`object-fit: cover`，主体放中间；没有则用渐变和 `artWord`。
- `badge` 是 hero 右上角小标签，如 `VOL. 03`。
- 必填 `title`、`datetime`、`location`；建议提供 `qrData` 或 `qr`。

### notice（通知/招募/要点）

```text
topbar:  logo + brand / topnote
eyebrow: 小标签
title:   主标题
subtitle:副标题
points:  01/02/03 编号要点（2–5 条）
meta:    时间 | 地点（可选）
footer:  二维码盒 + 标签
```

- `points` 建议每条一行，最多 5 条，超过会警告。
- 长内容优先放正文，不把大段说明塞进 `points`。
- 必填 `title`、`points`。

### statement（金句/观点）

```text
decor:     大色块/描边圆
topbar:    logo + brand / topnote
quote-mark:大引号
title:     宋体主标题（最多 4 行）
subtitle:  可选的补充句
body:      可选的出处/说明
tags:      可选标签
footer:    落款/周期 + 可选二维码
```

- 标题用 Noto Serif SC，强调整体气质。
- 无活动信息，不要硬塞时间地点。
- 必填 `title`。

### family（硬件/产品家族，16:9）

```text
topbar:  logo + topnote
eyebrow: 小标签（如 HARDWARE FAMILY）
title:   主标题（1 行）
subtitle:一句总述
grid:    产品卡片（见下方变体）
footer:  品牌落款/一句话
```

- 必填 `title`、`products`；每个产品需要 `name` 和 `image`，可选 `note`。
- 建议 8 款以内；超过 8 款会警告；`hero` / `lineup` 按 8 款设计，少于 8 款会警告。
- 产品图统一使用透明底高分辨率图；官网导航缩略图只能作为临时方案。
- 产品卡使用统一白底/边框/留白，用品牌色做连接，而不是给设备重新上色。
- 变体：`standard` 4×2 标准目录；`hero` 前 2 款放大 + 其余 6 款（按 8 款设计）；`lineup` 8 款一字排开，黄色家族带（按 8 款设计）。方向稿脚本已支持 16:9 `family`。

## 5.1 版式变体与方向稿

每个模板有一个默认变体；`event` / `notice` / `statement` / `family` 另有备选。内容里用 `variant` 指定，默认 `standard`。

| 模板 | `standard` | 备选变体 |
|---|---|---|
| `event` | 标题 + 主视觉 + 时间地点 + 二维码 | `type`：去掉大图，标题成为唯一焦点，`artWord` 作淡背景 |
| `notice` | 编号清单 | `cards`：每条要点独立成卡，适合手机阅读 |
| `statement` | 左对齐编辑手记 | `center`：居中请柬式排版 |
| `family` | 4×2 产品家族卡片 | `hero`：前 2 款放大 + 其余 6 款；`lineup`：8 款一字排开黄色家族带 |

方向稿由 `render/concept.mjs` 生成，默认组合：

- A：`standard` + 原主题；
- B：备选变体 + 原主题；
- C：`standard` + 相邻主题（warm→cool→bold→warm）；`family` 的 C 是 `lineup` + 原品牌主题。

方向稿只用一个尺寸（默认内容里的第一个 `format`），产出 `concept-sheet.png`：手机尺寸用三张 360px 预览，`family` 用三张 16:9 横版预览；每个方向附理由。它用于让老板/用户选方向，不是终稿。选定后把 `variant` / `theme` 写回 content，再正式渲染。

## 6. 图片与二维码

- **logo**：高度 56px；透明底 PNG 或 SVG 优先；宽高比不要拉变形。
- **配图**：优先横图（3:2 或 16:10），主体居中；竖图会被裁切。
- **二维码**：`event` 150px、`notice` 150px、`statement` 96px；`square` 按模板缩小。
- 二维码必须留白：模板的 QR 盒已提供白底和 padding；自动生成的二维码自带 4 个模块的静区。
- 如果使用自己的二维码图片，出图后应人工扫码验证；自动校验只能尝试解码，不能判断它是否指向正确页面。

## 7. 内容字段

字段完整列表、必填矩阵和示例见：

- `content/_template.yaml`
- [docs/workflow.md](workflow.md)
- [docs/wish-guide.md](wish-guide.md)

## 8. 扩展规则

### 加模板

1. 在 `templates/` 加 `xxx.html` 和 `xxx.css`；
2. 在 `render/render.mjs` 的 `TEMPLATES` 里登记必填字段和标题建议长度；
3. 给 `xiaohongshu` / `moments` / `square` 各写一段尺寸适配；
4. 用至少 2 个真实内容跑 `--all`，检查溢出、二维码、对比度；
5. 在 `docs/workflow.md` 的模板选择表里补一行。

### 加变体

1. 在对应模板 HTML 里用 `data-variant` 和 `variant` 字段做条件结构；
2. 在模板 CSS 里写 `html[data-variant="xxx"]` 的差异；
3. 在 `render/render.mjs` 的 `VARIANTS` 里登记合法值；
4. 在 `render/concept.mjs` 的 `DIRECTION_SETS` 里决定是否进入方向稿；
5. 三个尺寸各看一遍，再跑 `--all --strict`。

### 加尺寸

1. `render/render.mjs` 的 `FORMATS`；
2. `templates/base.css` 的 `--canvas-w/h`；
3. 对应模板 CSS 的尺寸覆盖；
4. 重新生成所有示例，检查标题自动缩放和 QR。

### 加字段

1. 在 `prepare()` 里归一化；
2. 在模板里用 Mustache 渲染；
3. 在 `content/_template.yaml` 补注释；
4. 在文档里说明是否必填。

### 加自动校验

优先加到 `render/render.mjs`，失败就退出，不要只打印警告。当前自动校验：输出尺寸、二维码回读、标题适配与 DOM 布局（渲染期 JS）、成品非空白/底部净空、主题对比度、广告法与占位符提示。严重问题直接失败，轻微问题进入警告并由 `--strict` 兜底。

## 9. 命名与归档

```text
out/<posterDate>_<id>_v<version>/
  ├─ <id>-<format>.png
  ├─ brief.yaml          有 brief 时归档
  ├─ content.yaml
  ├─ manifest.json       尺寸/字节/sha256/二维码/质检/版式
  └─ delivery/           --pack 时生成
      ├─ web/<id>-<format>.jpg
      ├─ README.txt
      └─ manifest.json

out/concepts/<posterDate>_<id>_v<version>/
  ├─ A/ B/ C/            三个方向的完整输出
  ├─ concept-sheet.png   A/B/C 对比板
  ├─ concept-sheet.html
  ├─ concept-manifest.json
  └─ README.txt
```

- `id` 用稳定、可读的名字，不用 `最终版`、`最终版2`。
- 改内容时 `version` 递增；同版本重渲染会覆盖旧图。
- `posterDate` 默认当天；活动海报建议填活动日期，方便按活动归档。

## 10. 交付前设计纪律（防机器感）

这一节借鉴了 luobo-design 的《海报的设计精华》和 duduhaibao 的 QA 纪律，转成适合本项目的可执行检查项。详情与授权见 [community-references.md](community-references.md)。

- **先想一个画面想法，再排版。** 不要“标题 + 信息 + 二维码”三段堆叠；没有照片时，event 模板用 `artWord` 或一句短标题撑起画面。
- **字是主角。** 一个焦点、层级拉开；标题短、粗、按意思断行，别让模型自动把词拆开。
- **颜色只给一个主角。** 一套主题里 `--accent` 只出现在少数关键位置；底、字、强调色三者克制。
- **少用“AI 感”装饰。** 没有来由的渐变铺底、毛玻璃卡片、随机光斑、emoji 图标堆砌，能不用就不用。
- **图片要么是真的，要么不放。** 没有真实照片就不要硬塞程序插画；活动/招募类优先用真实场景图。
- **文案写人话。** 不堆“赋能、闭环、全新升级”；不为填满画面加没用的数字和图标。
- **先缩到手机大小看一遍。** 标题读不清、二维码太小、底部信息被压，就在内容和版式上做减法。
