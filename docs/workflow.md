# 完整工作流

## 目标

让“按需出海报”变成一条稳定流水线：

1. 你用日常语言说需求（许愿）；
2. AI 把需求变成结构化内容；
3. 渲染器套模板、校验、出多尺寸；
4. 你确认或提出返修；
5. 成品进入归档，经验回到模板和清单。

核心原则：**版式由模板决定，内容由配置替换，正确性由自动校验和目检共同保证。**

不属于当前范围：印刷出血/CMYK、视频、复杂 3D 插画、完全自动的图片检索/授权判断。

---

## 角色分工

| 角色 | 负责 | 不负责 |
|---|---|---|
| 你 | 说清楚“发哪里、给谁看、要传达什么”；提供 logo/照片/二维码来源；最后拍板 | 不需要懂字体、像素、排版 |
| AI | 提炼字段；判断缺件；做参考研究；写需求卡；选模板/主题/尺寸；写内容草稿；出 A/B/C 方向稿；渲染；看成品；记录反馈 | 不凭空编造时间、地点、报名方式 |
| 渲染器 | 校验字段；套模板；启动无头浏览器；检查尺寸与二维码；归档 | 不判断活动信息真假 |
| 模板/主题 | 固定版式和视觉规则 | 不承载单张海报的临时内容 |

---

## 一次出图的完整路径

```text
你说需求
  → AI 提炼字段 / 缺件确认（最多问 2 个关键问题）
  → 参考研究（可选但推荐）：references/<id>.yaml + 参考板
  → 写需求卡 brief（目标、受众、创意概念、参考板、验收标准）
  → 选模板、主题、尺寸
  → 写 content 草稿
  → 出 A/B/C 方向稿 + 预览（手机 360px；family 16:9）
  → 老板选方向
  → 精修 content
  → 渲染 + 自动校验
  → AI/人 目检（标题、遮挡、裁切、信息层级）
  → 交付（给图 + 路径 + 提醒）
  → 返修（改配置再渲染）
  → 反馈记录 → 归档 + 复盘（补模板/清单）
```

---

## 阶段 0：一次性准备（只做一次）

- [ ] 放好 logo：`assets/logo/`
- [ ] 定品牌基础色或直接选一套主题（`warm` / `cool` / `bold`）
- [ ] 放好常用字体（已内置三套可商用字体，一般不用改）
- [ ] 准备常用照片素材：`assets/images/`
- [ ] 确认主要发布平台，对应尺寸：
  - 小红书 / 3:4 图 → `xiaohongshu`
  - 朋友圈 / 9:16 图 → `moments`
  - 群聊 / 方图 → `square`
- [ ] 用示例跑一遍 `poster.cmd`，确认本机能够出图

更多品牌与版式规则见 [design-spec.md](design-spec.md)。

---

## 阶段 1：接需求（许愿）

### 必须从需求里提炼

| 字段 | 说明 |
|---|---|
| 给谁看 / 发哪里 | 决定尺寸和语气 |
| 主题 | 这张海报要让人记住的一句话 |
| 时间、地点 | 活动/招募类必须有；金句类不需要 |
| 行动入口 | 二维码/链接/联系方式；活动类尽量有 |
| 素材 | logo、照片、已有二维码 |
| 感觉 | 暖 / 清冷 / 高对比 / 活泼 / 正式 |

### 缺件时怎么问

只问**真正阻塞出图**的信息，一次最多 2 个问题：

- 没有时间/地点，且是活动海报 → 问时间、地点
- 没有二维码/链接，且是活动/招募 → 问“报名入口是什么”
- 没有主标题 → 问“最想让人记住的一句话”
- 没有指定平台 → 默认小红书 3:4，先出图再确认
- 没有指定风格 → 用默认主题，先出图再换

不要问：字体、字号、hex、分辨率、边距、出血。这些由模板决定。

### 不要编造

时间、地点、报名方式、联系人、价格、名额——缺失就问或留空，不能自行补一个看起来合理的值。

### 写需求卡（brief）

把上面的信息写成一页需求卡，保存为 `briefs/<id>.yaml`，并在内容里用 `brief:` 引用。需求卡模板：`briefs/_template.yaml`。

最少要有：

- 目标：让谁做什么；
- 受众：给谁看；
- 发布平台 / 尺寸；
- 核心信息：只能记住的一句话；
- 必须出现的信息（时间、地点、二维码、logo 等）；
- 老板明确不要什么；
- 验收标准：怎样算过；
- **Brief v2 商业策略**：商业问题、可衡量目标、受众洞察、核心主张、创意概念、支持证据、品牌语气（use/avoid）、合规声明和待核实的 claim；
- **参考板**：可选，`referenceBoard: references/<id>.yaml`。

需求卡不决定字体和像素，它决定“做什么、给谁看、怎样算对”。AI 写完后，让用户/老板确认一页即可；不要在未确认方向时进入精修。

### 参考研究（可选但推荐）

在出方向之前，Agent 先用当前环境可用的搜索/浏览工具找 3–6 个参考，按 `docs/reference-workflow.md` 写 `references/<id>.yaml`，然后：

```powershell
node render/reference.mjs references/<id>.yaml
# 需要页面截图时
node render/reference.mjs references/<id>.yaml --capture
```

参考板只借方法，不复制版式、图片或文案；第三方截图默认放在 `assets/references/`，不提交 Git，采用前确认授权。

---

## 阶段 2：做决策

### 模板选择

| 需求特征 | 模板 |
|---|---|
| 有时间/地点，要别人报名、扫码、来现场 | `event` |
| 招募、通知、规则、流程、清单、要点说明 | `notice` |
| 金句、观点、节日祝福、品牌态度、无活动信息 | `statement` |
| 多款硬件/产品家族、产品矩阵、16:9 横版展示 | `family` |

### 主题选择

| 感觉 | 主题 |
|---|---|
| 温暖、生活、读书、社区、手作 | `warm` |
| 清冷、理性、公益、环保、科技 | `cool` |
| 冲击、年轻、运动、促销、态度表达 | `bold` |
| 收钱吧/公司品牌 | `shouqianba`（黄 #FFC106 / 深蓝 #071B37） |

默认用 `warm`。品牌已有主色时，优先选最接近的主题，不要临时改模板颜色。

### 尺寸选择

| 发布位置 | 格式 | 尺寸 |
|---|---|---|
| 小红书 | `xiaohongshu` | 1080×1440 |
| 朋友圈、故事、群竖图 | `moments` | 1080×1920 |
| 群方图、头像式通知 | `square` | 1080×1080 |
| 16:9 横版海报 / PPT 一页 / 屏幕展示 | `wide` | 1920×1080 |

可以同时选多个尺寸。一份内容多尺寸，模板会按比例调整字号和区块。

### 字段必填矩阵

| 字段 | event | notice | statement | family |
|---|---|---|---|---|
| `title` | 必填 | 必填 | 必填 | 必填 |
| `datetime` / `location` | 必填 | 可选 | 不用 | 不用 |
| `points` | 不用 | 必填（2–5 条） | 不用 | 不用 |
| `products` | 不用 | 不用 | 不用 | 必填（≤ 8 款，含 name/image） |
| `qrData` / `qr` | 建议有 | 建议有 | 可选 | 不用 |
| `photo` | 可选 | 不用 | 不用 | 不用 |
| `tags` | 可选 | 可选 | 可选 | 不用 |

---

## 阶段 3：写内容配置

复制 `content/_template.yaml`，另存为 `content/<场景>/<id>.yaml`，填写字段。

示例（活动）：

```yaml
id: reading-club
posterDate: "2026-12-27"
version: 1
template: event
theme: warm
formats: [xiaohongshu, moments, square]

brand: 周末读书会
topnote: WEEKEND READING CLUB
eyebrow: 周六读书会
title: "把周末\n还给一本书"
subtitle: "《人间值得》线下共读，带一本你最近读完的书"
datetime: "12 月 27 日 周六 14:00"
location: "三楼共享客厅"
cta: "扫码报名"
ctaNote: "限 20 人 · 免费参加"
tags: [免费参加, 限 20 人, 带书来]
qrData: "https://example.com/reading-club"
```

约定：

- 用 `\n` 手动控制标题换行；没有换行时浏览器会自动折行。
- 标题会自动缩小以适应行数，但能精简就精简。
- 二维码优先填 `qrData`（链接/文本，自动生成并校验）；已有二维码图片时用 `qr`。
- `photo` 留空时，`event` 模板用 `artWord` 生成艺术字区域。
- 改版时把 `version` 加 1。

完整字段说明见 [wish-guide.md](wish-guide.md) 和 `content/_template.yaml`。

---

## 阶段 3.5：先出方向稿（A/B/C）

不要一上来就精修。先把同一份内容做成 2–3 个方向，让老板选：

```powershell
node render/concept.mjs content/xxx.yaml
# 指定尺寸
node render/concept.mjs content/xxx.yaml --format moments
```

输出在 `out/concepts/<日期>_<id>_v<版本>/`：

- `A/` `B/` `C/`：三个方向，各自包含 PNG、content、brief、manifest；
- `concept-sheet.png`：对比板，含手机 360px / family 16:9 预览和一句设计理由；
- `concept-sheet.html`：可点开看大图；
- `concept-manifest.json` / `README.txt`：方向、版式、主题和采用方法。

当前预设：

- `event`：A 稳重清晰（standard）/ B 大字态度（type）/ C 换一种气质（换主题）；
- `notice`：A 清单直给（standard）/ B 卡片分块（cards）/ C 换一种气质（换主题）；
- `statement`：A 编辑手记（standard）/ B 居中请柬（center）/ C 换一种气质（换主题）；
- `family`：A 标准目录（standard）/ B 双主角（hero）/ C 家族阅兵（lineup）；只支持 `wide`，B/C 按 8 款产品设计。

老板选定后，把对应方向的 `variant` / `theme` 写回内容，再进入正式渲染。方向未定时，不做像素级精修。

---

## 阶段 4：渲染与自动校验

```powershell
node render/render.mjs content/examples/reading-club.yaml
```

会自动做：

1. 读取 YAML，检查模板、主题、尺寸、必填字段、素材路径，以及主题对比度、广告法绝对化用语和占位符；
2. 按每个尺寸渲染 HTML；
3. 用无头 Chrome/Edge 截图，同时取回页面脚本写出的 DOM 布局质检结果；
4. 检查 PNG 宽高是否等于目标尺寸；
5. 检查画面是否几乎空白、底部 24px 是否被内容侵入；
6. 如果 `qrData` 生成了二维码：从成图里解码二维码，并与原内容比对；
7. 写出 `manifest.json`（含字节数、sha256、布局/像素质检）、复制 `content.yaml`；
8. 需要交付包时加 `--pack`，额外生成 `delivery/web/*.jpg`、`delivery/README.txt`；
9. 输出到 `out/<日期>_<id>_v<版本>/`。

自动校验不等同于全部质量。它不检查错别字、信息真假、平台 UI 安全区、画面是否好看、人物是否被裁切。这些在阶段 5 做。媒体投放规格见 [delivery-guide.md](delivery-guide.md)。

---

## 阶段 4.5：机械复核

```powershell
node render/review.mjs content/xxx.yaml --strict
```

它会检查：

- brief 是否补齐 Brief v2 的商业策略字段；
- 成品目录/manifest 是否存在，二维码/交付包是否完整；
- manifest 里的渲染警告、DOM 质检；
- 产品图/配图的分辨率是否过低；
- 输出 `out/<...>/review-auto.md`。

这一步只能检查“机器能证明的部分”。brief 缺策略、产品图只有小图、没有 pack，都会被标成 NEEDS REVISION。

---

## 阶段 5：目检

至少看一遍最终 PNG：

- [ ] 标题是否被裁切、压到副标题、或缩得过小
- [ ] 时间、地点、二维码/链接是否正确
- [ ] 二维码看起来是否清楚、四角留白足够
- [ ] 图片主体是否在画面内（不是只看到背景）
- [ ] 文字和底部标签是否溢出
- [ ] 手机缩略图下，第一眼能不能看到主标题
- [ ] 按投放平台检查底部安全区（小红书详情页、Story 等），关键信息没有被 UI 盖住；参考 [delivery-guide.md](delivery-guide.md)
- [ ] logo 是否清楚、没有变形
- [ ] 使用 `--pack` 时，再看一遍 `delivery/web/` 里的 JPEG，而不是只看 PNG

可以对照 [checklist.md](checklist.md)；并按 [design-review-rubric.md](design-review-rubric.md) 的 10 项打 0/1/2 分，记录到 `feedback/design-review-<id>.yaml`。总分低于 16 或有硬性否决项：先改，不交付。AI 出图时应自己先看图再交付。

---

## 阶段 6：交付与返修

交付时说清三件事：

1. 成品在哪里（文件夹/文件名，`--pack` 时说明 `delivery/` 路径）；
2. 哪些尺寸已经生成；
3. 有没有警告或仍需人工确认的点（含二维码校验、平台安全区）。

常见返修指令与对应动作：

| 你说 | 动作 |
|---|---|
| 标题再大/小一点 | 调整标题文案或模板字号；必要时换尺寸 |
| 换暖/冷/高对比 | 改 `theme` |
| 换成竖版/方图/小红书 | 改 `formats` |
| 换图 | 改 `photo` 或换素材 |
| 二维码不对 | 改 `qrData` / `qr`，重新渲染并校验 |
| 字太多 | 精简 `subtitle` / `points` / `tags` |
| 换一种版式 | 改 `template`，内容字段尽量复用 |
| 活动信息改了 | 改 `datetime` / `location`，`version` +1 |

结构性改动（比如新增一个版式、整体改字体）回模板/主题里做，不在单张内容上加一次性补丁。

### 反馈记录

每次老板选定方向、否决一版或给出“大气/高级/太满”之类的评价后，记录到 `feedback/<日期>_<id>.yaml`：

- `bossWords`：老板原话；
- `translatedActions`：实际改了哪些动作；
- `chosen`：最终选择的方向、版式、主题；
- `outcome`：通过 / 再改 / 否掉；
- `whatWorked` / `whatToAvoid`：下次复用/避开什么。

翻译表在 [feedback-lexicon.md](feedback-lexicon.md)，模板在 `feedback/_template.yaml`，积累在 `feedback/taste-profile.md`。

---

## 阶段 7：归档与升级

- 保留每次的 `brief.yaml`、`content.yaml` 和 `manifest.json`，方便追溯。
- 把老板的选择和反馈记到 `feedback/`，并更新 `feedback/taste-profile.md`。
- 改版用 `version` 区分，不要覆盖旧图。
- 每做完一批，回看：
  - 哪个指令反复出现？能不能成为默认值？
  - 哪个模板最常用？是否值得再加一个变体？
  - 哪个错误反复发生？补进清单或自动校验。
- 模板、主题、尺寸只在“多个需求都适用”时升级，避免为单张图把通用规则改坏。

---

## 完成定义（Definition of Done）

一张海报只有在以下都满足时才算完成：

1. 需求卡里的目标、受众、必须出现的信息和验收标准已确认；
2. Brief v2 的商业策略字段已补齐，或明确标记待确认；
3. 如果有多个方向，老板已经选定 A/B/C；
4. 内容校验通过，无未处理警告，布局/像素质检通过；
5. 所有目标尺寸都生成成功；
6. 二维码在成图中可解码且内容正确（如果有二维码）；
7. 标题、图片、底部信息没有明显遮挡/溢出；
8. 活动信息与原始需求一致；
9. `review.mjs --strict` 通过（或已明确接受剩余警告）；
10. 10 项设计复核总分 ≥ 16，且无硬性否决项；
11. 成品路径和版本已经记录，平台安全区已人工确认；
12. 老板的选择和反馈已经写入 `feedback/`。
