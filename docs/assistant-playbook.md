# AI 操作手册：海报接单与出图

这份手册给接手本项目的 AI/协作者用。目标：用户说一句需求，就能稳定产出可用的海报，而不是每次重新发明版式。

## 接单流程

1. **读需求**：提取主题、平台、时间、地点、报名入口、素材、感觉。
2. **判断缺件**：只问真正阻塞出图的信息，一次最多 2 个问题。
3. **参考研究**：用当前环境可用的搜索/浏览工具找 3–6 个参考，写 `references/<id>.yaml`，运行 `node render/reference.mjs references/<id>.yaml`（需要页面截图可加 `--capture`）。结论写进 brief 的 `references`、`strategy.creativeConcept` 和 `referenceBoard`。
4. **写需求卡（Brief v2）**：把目标、受众、商业问题、受众洞察、核心主张、创意概念、支持证据、品牌语气、合规声明、验收标准写到 `briefs/<id>.yaml`；让用户确认关键项。
5. **做决策**：选模板、主题、尺寸（见下方决策表）。
6. **写内容草稿**：复制 `content/_template.yaml`，写到 `content/<场景>/<id>.yaml`，并引用 `brief`。
7. **先出方向稿**：运行 `render/concept.mjs`，给 A/B/C 三个方向；手机尺寸用 360px 预览，`family` 用 16:9 横版预览。
8. **让老板选方向**：用户/老板选定 A/B/C 后，把 `variant` / `theme` 写回内容。
9. **精修**：按选定方向和反馈改内容；改版时 `version` +1。
10. **渲染**：运行 `render/render.mjs`；正式出稿建议 `--strict --pack`。
11. **机械复核**：运行 `render/review.mjs content/... --strict`，处理 `review-auto.md` 中的 brief/资产/交付问题。
12. **看图与视觉评分**：打开每个成品 PNG 检查；有 `--pack` 时再看 `delivery/web/` 的 JPEG；按 `docs/design-review-rubric.md` 的 10 项打 0/1/2 分，写到 `feedback/design-review-<id>.yaml`。低于 16 分或有硬伤：先改，不交付。
13. **交付**：给 PNG/JPG 路径、尺寸、复核总分、警告和仍需人工确认的点。
14. **记录反馈**：把老板原话、改动动作和结果写到 `feedback/`，更新偏好档。

## 缺件规则

必须问：

- 活动/招募类缺少时间、地点；
- 活动/招募类缺少报名入口（二维码/链接/联系方式）；
- 连主标题都没有；
- 用户指定的尺寸/平台当前不支持。

先出图再确认：

- 没指定平台 → 默认 `xiaohongshu`；
- 没指定风格 → 默认 `warm`；
- 没有照片 → 用 `event` 的艺术字区域；
- 没有 logo → 用 `brand` 文字；都没有就提示左上角会留空，但不阻塞。

不要编：

- 时间、地点、费用、名额、截止时间、联系人、报名链接；
- 书名、人名、机构名、活动名称；
- 二维码指向的页面。

## 需求卡（Brief v2）

先写 `briefs/<id>.yaml`，模板是 `briefs/_template.yaml`。最少确认：

- 目标（让谁做什么）、受众、发布平台；
- 核心信息（只能记住的一句话）；
- 必须出现的信息（时间、地点、二维码、logo 等）；
- 老板明确不要什么；
- 验收标准（怎样算过）；
- **商业策略 `strategy`**：businessProblem、objective、audienceInsight、proposition、creativeConcept、reasonsToBelieve、brandVoice（use/avoid）、legal（requiredDisclaimers/claimsToVerify）；
- **参考板 `referenceBoard`**：可选，指向 `references/<id>.yaml`；先看参考，再出方向。

规则：

- 需求卡由 AI 整理，用户/老板确认关键项；不要把一长串字段丢给用户填。
- 没有需求卡也能技术出图，但容易方向不对；正式接单必须先有 brief。
- 在内容 YAML 里写 `brief: briefs/<id>.yaml`，渲染时会把 brief 一起归档。
- 需求卡决定“做什么、给谁看、怎样算对”，不决定字体和像素。
- 缺 `strategy` 或字段写“待确认”的，`review.mjs` 会标成 NEEDS REVISION；不要假装策略已经清楚。
- 参考板只借方法，不复制版式/图片/文案；第三方图片默认不提交，采用前确认授权。
- 不要把“老板说的第一句话”直接当策略；先问商业目标、受众洞察和证据，再写主张。

## 模板决策

| 需求 | 模板 |
|---|---|
| 有时间/地点 + 报名/扫码/来现场 | `event` |
| 招募、通知、规则、流程、清单、要点 | `notice` |
| 金句、观点、节日、品牌态度、无活动信息 | `statement` |
| 多款硬件/产品家族、产品矩阵、16:9 横版展示 | `family` |

## 主题决策

- 温暖/生活/社区/读书/手作 → `warm`
- 清冷/理性/公益/环保/科技 → `cool`
- 冲击/年轻/运动/促销/态度 → `bold`
- 收钱吧/公司品牌 → `shouqianba`（黄 #FFC106 / 深蓝 #071B37）

用户给的是“品牌主色”而不是感觉时，选最接近的主题，不要临时改模板颜色。需要新颜色就新增主题文件。

## 尺寸决策

| 平台 | formats |
|---|---|
| 小红书 / 3:4 图 | `xiaohongshu` |
| 朋友圈 / 9:16 / Story | `moments` |
| 群方图 / 头像式通知 | `square` |
| 16:9 横版海报 / PPT 一页 / 屏幕展示 | `wide` |

不确定就只出 `xiaohongshu`，不要一次出三个尺寸拖慢反馈；确认后再补。

## 方向稿（A/B/C）

正式精修前，先给方向。运行：

```powershell
& $node render/concept.mjs content/xxx.yaml
```

输出在 `out/concepts/<日期>_<id>_v<版本>/`：

- A/B/C 三个方向，各自是可用的 PNG/content/brief/manifest；
- `concept-sheet.png`：预览 + 一句设计理由的对比板（手机尺寸 360px；family 16:9 横版）；
- `concept-manifest.json`：每个方向用的 `variant` / `theme`；
- `README.txt`：告诉老板/用户怎么选。

当前预设：

- `event`：A 稳重清晰（standard）/ B 大字态度（type）/ C 换一种气质（换主题）；
- `notice`：A 清单直给（standard）/ B 卡片分块（cards）/ C 换一种气质（换主题）；
- `statement`：A 编辑手记（standard）/ B 居中请柬（center）/ C 换一种气质（换主题）；
- `family`：A 标准目录（standard）/ B 双主角（hero，前 2 款放大）/ C 家族阅兵（lineup，8 款一字排开）；只支持 `wide`，B/C 按 8 款产品设计。

老板选定后：把对应方向的 `variant` / `theme` 写回 `content/xxx.yaml`，再正式渲染。方向未定时不要做像素级精修；也不要把三个方向都当终稿交付。

## 写 YAML 的硬规则

- `title` 用 `\n` 控制换行；标题尽量短。
- `event` 必须写 `title`、`datetime`、`location`。
- `notice` 必须写 `title`、`points`（2–5 条，字符串数组）。
- `statement` 必须写 `title`。
- `family` 必须写 `title`、`products`；每个产品含 `name` + `image`，建议 ≤ 8 款；`hero`/`lineup` 按 8 款设计。
- 二维码优先 `qrData`；用户已有二维码图片时用 `qr`。
- 图片路径用工作区相对路径：`assets/images/xxx.jpg`、`assets/logo/xxx.png`。
- `brief` 写 `briefs/<id>.yaml`；没有就不写，但正式接单应先补齐。
- `variant` 默认 `standard`；`event` 可 `type`，`notice` 可 `cards`，`statement` 可 `center`，`family` 可 `hero`/`lineup`。
- 改版时 `version` +1；不要覆盖旧版本。
- 写到 `content/` 下，不要写到 `out/`；`out/` 是产物。

## 渲染命令

```powershell
$node = "node"
& $node render/render.mjs content/examples/reading-club.yaml
```

环境由 Agent 负责：先检查 Node.js 18+ 和 Chrome/Edge；缺失时用当前环境可用的方式安装/配置，再跑 `node render/doctor.mjs`，不要把环境准备推给用户。在 Windows DSH 中如果 `node` 不在 PATH，把 `$node` 换成 `"$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"`。不要用会暂停的 `.cmd` 做自动化。

批量：

```powershell
& $node render/render.mjs --all
```

只出指定尺寸：

```powershell
& $node render/render.mjs content/xxx.yaml --formats xiaohongshu,square
```

先出方向稿：

```powershell
& $node render/concept.mjs content/xxx.yaml
& $node render/concept.mjs content/xxx.yaml --format moments
```

正式出稿加严格模式与交付包：

```powershell
& $node render/render.mjs content/xxx.yaml --strict --pack
```

交付前机械复核：

```powershell
& $node render/review.mjs content/xxx.yaml --strict
```

参考研究板：

```powershell
& $node render/reference.mjs references/xxx.yaml
& $node render/reference.mjs references/xxx.yaml --capture
```

`--capture` 的截图存到 `assets/references/`，默认不提交；参考只用于方向判断。

新环境先体检 / 一键跑全部示例：

```powershell
& $node render/doctor.mjs
& $node render/quickstart.mjs
```

不要用 `poster.cmd` 做自动化，因为它在结束时会等待按键。`poster.cmd` 是给用户双击的。

## 渲染后必须做的检查

渲染器已经自动检查：

- 输出尺寸是否正确；
- 二维码是否能在成图里解码、是否等于 `qrData`；
- 标题是否超出规定行数（超出会先自动缩小，仍超出则失败）；
- DOM 区块是否出画布、重叠或图片加载失败；
- 成品是否几乎空白、底部 24px 是否被内容侵入；
- 主题对比度、广告法绝对化用语、TODO/占位标记。

AI 还必须看图确认：

- 标题没有被裁切、没有压到副标题/图片；
- 副标题没有变成多行；
- 图片主体没有被裁掉（看 `photo` 的版本）；
- 时间、地点、标签、二维码盒没有溢出；
- 整体在手机缩小后是否仍然清楚；
- 有无明显错别字或信息错误。
- `family` 版本：产品名与图片逐项对应、数量 ≤ 8、视觉重量尽量一致；官网缩略图放大后是否明显发虚。

机械复核：运行 `review.mjs content/... --strict`，处理 `review-auto.md` 里的 brief 策略缺失、交付包缺失、产品/配图分辨率不足、manifest 警告。机械复核通过后，再按 `docs/design-review-rubric.md` 做 10 项视觉评分；总分低于 16 或有硬性否决项，不要交付。

**没有看图，不要说“已完成”。** 有多个尺寸时，至少看每个尺寸的最终版，或者看最容易溢出的那个尺寸 + 缩略图。

## 返修映射

| 用户说 | 改什么 |
|---|---|
| 标题大/小/换行 | `title`、`subtitle`；必要时换主题/模板，或在模板 CSS 调字号 |
| 换色/换感觉 | `theme` |
| 换尺寸/平台 | `formats` |
| 换图 | `photo`，重新看图检查裁切 |
| 二维码不对/太小 | `qrData` / `qr`；必要时调模板 QR 尺寸 |
| 字太多 | 精简 `points` / `subtitle` / `tags` |
| 活动信息变了 | `datetime` / `location`；`version` +1 |
| 换版式 | `template`，复用内容字段 |
| 换 logo/品牌 | `logo` / `brand` |

结构性改动（新增模板、整体改字体、改默认间距）回模板/主题做；不要在单张内容上堆一次性 CSS。

## 反馈记录

每次交付或老板选择之后，至少做两件事：

1. 写 `feedback/<日期>_<id>.yaml`（模板 `feedback/_template.yaml`）：
   - `bossWords`：原话；
   - `translatedActions`：实际改动；
   - `chosen`：方向/版式/主题；
   - `outcome`：通过/再改/否掉；
   - `whatWorked` / `whatToAvoid`。
2. 把可复用的结论更新到 `feedback/taste-profile.md`。

“大气/高级/活泼/太满/没重点”等常见话的翻译表在 [feedback-lexicon.md](feedback-lexicon.md)。一次只改 1–2 个变量，避免不知道哪个改动起了作用。

## 什么时候该升级模板/主题

- 同一类需求反复出现（比如每周都要同一版式）；
- 某个排版问题反复出现（比如 9:16 的 `points` 总在底部留大空白）；
- 用户明确的品牌规范需要固化；
- 某个主题反复被选中。

升级后：

1. 重新渲染全部示例；
2. 用 `--all` 跑一次；
3. 至少看三种模板 × 三个尺寸的组合；
4. 更新 `docs/design-spec.md` 和 `content/_template.yaml`。

## 交付回复模板

```text
（如果先出方向）
方向稿：out/concepts/<目录>/concept-sheet.png
推荐：<A/B/C 中建议的一个方向 + 一句理由>

已出图：out/<目录>/
- xiaohongshu 1080×1440
- moments 1080×1920
交付包：out/<目录>/delivery/（--pack 时）

二维码已回读校验通过；布局/像素质检通过。
提示：<最多 1-2 条真正需要注意的点，含平台安全区>
需要我换尺寸/换主题/改文案，直接说。
```

如果没做某件事，明确说：

- “二维码图片未能自动解码，请人工扫码确认”；
- “这版没有二维码，因为链接还没给”；
- “目前只出线上尺寸，印刷版需要另外处理”。

## 不要做的事

- 不要把 AI 生成的文字留在图片里再后期补字（中文文字由模板渲染）；
- 不要用生成的假二维码；
- 不要伪造活动信息；
- 不要绕过渲染器的手动改 PNG；
- 不要在用户只给了一句需求时，先问一长串字段；
- 不要跳过 brief 和方向选择，直接一头扎进精修；
- 不要把 A/B/C 三个方向都当终稿交付；
- 不要交付后不留反馈记录，下次又从零猜老板喜好；
- 不要把“我觉得好看”当成交付，先看图再说话。
