# 海报工作流 · Poster Workflow

> 一句话：**你说需求 → AI 填内容 → 模板渲染 → 自动校验 → 多尺寸交付**。  
> 目标是把“每次重新排版”变成“每次只换内容”。

**第一次使用，先看 [START_HERE.md](START_HERE.md)。**  
**交接给同事：看 [HANDOVER.md](HANDOVER.md)。**

面向线上社媒（朋友圈 / 小红书 / 群）的按需海报生产。第一版已经跑通完整闭环，并且用 4 个示例验证过出图与二维码校验。

## 现在能做什么

- **4 个模板**：`event`（活动/报名）、`notice`（通知/招募/要点）、`statement`（金句/观点）、`family`（硬件/产品家族）
- **`family` 版式**：`standard` 标准目录、`hero` 双主角、`lineup` 家族阅兵
- **3 套通用风格 + 1 套品牌主题**：`warm`（暖）、`cool`（清冷）、`bold`（高对比），以及 `shouqianba`（收钱吧黄/深蓝）
- **4 个尺寸**：`xiaohongshu` 1080×1440、`moments` 1080×1920、`square` 1080×1080、`wide` 1920×1080
- **需求卡 brief v2**：目标/受众/商业问题/受众洞察/核心主张/创意概念/支持证据/品牌语气/合规声明/参考板/验收标准；出图时随成品一起归档
- **参考研究板**：用 YAML 记录竞品/风格/品牌参考，生成带“借鉴/避免”的 1600px 参考板；`--capture` 可自动截取页面顶部
- **版式变体**：`event` 支持 standard/type，`notice` 支持 standard/cards，`statement` 支持 standard/center
- **3 个方向稿**：同一份内容出 A/B/C 三个方向，带预览和一句设计理由，供老板选；`family` 也支持 16:9 横版方向（标准目录 / 双主角 / 家族阅兵）
- **交付前设计复核**：`review.mjs` 自动检查 brief 策略字段、成品/manifest、二维码、交付包和图片分辨率；视觉部分用 10 项评分表
- **一键体检/上手**：`doctor.mjs` 检查环境，`quickstart.mjs` 一次跑完体检 + 全部示例
- **反馈记录**：反馈模板 + “老板语言→设计动作”词表 + 偏好档，让下一次更准
- **内容配置 → PNG 一键渲染**：一份 YAML，可同时出多个尺寸
- **自动校验**：输出尺寸、二维码回读、DOM 布局（标题溢出/区块重叠/出画布）、成品非空白与底部净空、主题对比度；广告法与占位符只提示
- **二维码**：填 `qrData` 自动生成并回读校验；也可以传自己的二维码图片
- **本地字体**：Noto Sans SC / Noto Serif SC / ZCOOL KuaiLe，均为可商用开源字体
- **归档**：每张海报输出独立文件夹，带 `brief.yaml`、`content.yaml`、`manifest.json`、PNG；`--pack` 再补 RGB JPEG 交付包
- **交付包**：`delivery/web/*.jpg` + README + 带 sha256 的 manifest，适合直接上传平台

## 环境要求（Agent 负责）

- **人只需要发需求**：不需要装 Node/Chrome，也不需要运行命令；
- **Agent 负责检查、安装和配置**：Node.js 18+、本机 Chrome/Edge；缺失时由 Agent 用当前环境可用方式处理；
- **只查看/使用成品图**：不需要装任何东西，直接打开 `out/` 里的 PNG/JPG；
- Windows 操作者可直接双击 `poster.cmd` / `concept.cmd`；macOS/Linux 用 `node` 命令；这些是 Agent/操作者步骤，不是普通用户的步骤；
- 依赖已经 vendored，不需要 `npm install`；
- 第一次使用建议跑 `node render/quickstart.mjs`（体检 + 全部示例）；只想验证环境也可以先跑 `node render/doctor.mjs`；
- 在 Windows DSH 环境中，如果 `node` 不在 PATH，`.cmd` 会自动查找 `%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`；Agent 自动化调用建议直接用这个路径调用 `node`，不要用会在结尾暂停的 `.cmd`。

## 快速开始

> 下面的命令是给 Agent/操作者的，0 基础用户不需要执行；用户只需要说需求、提供素材、选 A/B/C。

1. **换 logo**：把你的 logo 放进 `assets/logo/`，在内容里写 `logo: assets/logo/你的文件.png`。不写 logo 时，左上角显示 `brand` 文字。
2. **先写需求卡**：把你的需求发给我，我会整理成 `briefs/<id>.yaml`；你自己填也可以，模板在 `briefs/_template.yaml`。
3. **先出方向**：运行 `concept.cmd`（或 `node render/concept.mjs content/<id>.yaml`），先拿 A/B/C 三个方向、预览和推荐理由。
4. **老板选方向**：选定 A/B/C 后，把对应的 `variant` / `theme` 写回内容；也可以直接让我改。
5. **正式出图**：双击 `poster.cmd`，会渲染 `content/` 下所有内容并生成交付包；也可以把单个 YAML 拖到 `poster.cmd` 上。
6. **自动复核**：运行 `node render/review.mjs content/<id>.yaml --strict`，处理 `review-auto.md` 里的机械问题；再看图做 10 项视觉评分（`docs/design-review-rubric.md`）。
7. **取图**：打开 `out/<日期>_<id>_v<版本>/`，PNG 在根目录，可直接上传的 JPEG 在 `delivery/web/`。

更多说明：

- 你只需要知道怎么“许愿”：看 [docs/wish-guide.md](docs/wish-guide.md)
- 完整流程与角色分工：看 [docs/workflow.md](docs/workflow.md)
- 设计规则与模板结构：看 [docs/design-spec.md](docs/design-spec.md)
- 出图后的检查清单：看 [docs/checklist.md](docs/checklist.md)
- 交付前设计评分表：看 [docs/design-review-rubric.md](docs/design-review-rubric.md)
- 参考研究与参考板：看 [docs/reference-workflow.md](docs/reference-workflow.md)
- 交接说明和试用建议：看 [HANDOVER.md](HANDOVER.md)
- 投放尺寸、安全区与交付包：看 [docs/delivery-guide.md](docs/delivery-guide.md)
- 让 AI/新会话按同样方法接单：看 [docs/assistant-playbook.md](docs/assistant-playbook.md)
- 给直接读仓库的 Agent：先看 [AGENTS.md](AGENTS.md)
- 第三方库和字体许可：[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- 专业流程对照复核：[docs/professional-workflow-audit.md](docs/professional-workflow-audit.md)
- “老板说大气/高级/太满”怎么改：看 [docs/feedback-lexicon.md](docs/feedback-lexicon.md)
- 收钱吧品牌主题与素材说明：看 [docs/brand-shouqianba.md](docs/brand-shouqianba.md)
- 需求卡模板：看 [briefs/_template.yaml](briefs/_template.yaml)
- 参考研究模板：看 [references/_template.yaml](references/_template.yaml)
- 收钱吧硬件参考研究：看 [references/shouqianba-hardware.yaml](references/shouqianba-hardware.yaml)
- 设计复核记录模板：看 [feedback/_design-review.yaml](feedback/_design-review.yaml)
- 反馈记录模板：看 [feedback/_template.yaml](feedback/_template.yaml)
- 社区项目调研与借鉴记录：看 [docs/community-references.md](docs/community-references.md)

## 示例

![四个示例总览](docs/gallery.png)

四个示例内容在 `content/examples/` 下，可以直接改着试：

- [reading-club.yaml](content/examples/reading-club.yaml)：活动，自动艺术字
- [reading-club-photo.yaml](content/examples/reading-club-photo.yaml)：活动，带图
- [volunteer-recruit.yaml](content/examples/volunteer-recruit.yaml)：招募/要点
- [weekly-note.yaml](content/examples/weekly-note.yaml)：金句/观点

总览图可用 `render/build-gallery.py` 重新生成（需要 Pillow）。

## 方向稿示例

同一份内容先出 A/B/C 三个方向，让老板选，再精修：

![方向稿示例](docs/direction-sheet-example.png)

- A：稳重清晰（保留主视觉）
- B：大字态度（去掉大图，标题成为焦点）
- C：换一种气质（换一套色彩）

方向稿生成命令：

```powershell
node render/concept.mjs content/examples/reading-club.yaml
```

生成结果在 `out/concepts/<日期>_<id>_v<版本>/`，包含 A/B/C 三个目录、`concept-sheet.png`、`concept-sheet.html` 和 `concept-manifest.json`。

方向稿选项：`--format`（xiaohongshu/moments/square/wide）、`--out`、`--browser`。`family` 模板只能用 `wide`。也可以双击 `concept.cmd`，或把内容 YAML 拖到它上面。

## 实战案例：收钱吧硬件家族

按“参考美团、学一点苹果”的要求做的第一版 16:9 硬件家族海报：

![收钱吧硬件家族](out/2026-12-24_shouqianba-hardware-family_v1/shouqianba-hardware-family-wide.png)

- 内容配置：[content/shouqianba/hardware-family.yaml](content/shouqianba/hardware-family.yaml)
- 需求卡：[briefs/shouqianba-hardware-family.yaml](briefs/shouqianba-hardware-family.yaml)
- 品牌资产与素材说明：[docs/brand-shouqianba.md](docs/brand-shouqianba.md)
- 尺寸：1920×1080，横版 16:9；8 款产品，使用官网公开产品图。
- 方向稿：`node render/concept.mjs content/shouqianba/hardware-family.yaml` 可出标准目录 / 双主角 / 家族阅兵三个 16:9 方向。
- 高清素材需求：[docs/asset-request-shouqianba-hardware.md](docs/asset-request-shouqianba-hardware.md)

![收钱吧硬件家族方向稿](docs/family-directions-example.png)

参考研究板示例（`--capture` 可为无图条目补页面截图）：

![参考研究板示例](docs/reference-board-example.png)

## 目录结构

```text
poster/
├─ poster.cmd                 双击出图（默认同时生成 --pack 交付包）
├─ concept.cmd                双击/拖 YAML：先出 A/B/C 方向稿
├─ README.md
├─ START_HERE.md              第一次使用先看这页
├─ HANDOVER.md                交接给同事的说明、话术和试用建议
├─ AGENTS.md                  AI/Agent 接单入口
├─ NOTICE.md                  使用范围与品牌资产说明
├─ THIRD_PARTY_NOTICES.md     第三方库/字体许可
├─ assets/
│  ├─ logo/                   你的 logo；带一个示例 logo 和占位图
│  ├─ fonts/                  本地 woff2 字体 + 授权说明
│  ├─ images/                 配图（示例里有一张读书会插画）
│  ├─ icons/                  预留
│  └─ qr/                     预留：自己的二维码图片
├─ templates/
│  ├─ base.css                字体、画布、公共组件
│  ├─ event.css / statement.css / notice.css / family.css
│  ├─ event.html / statement.html / notice.html / family.html
│  ├─ concept-sheet.html/css  方向稿对比板
│  ├─ reference-board.html/css 参考研究板
│  └─ themes/                 warm.css / cool.css / bold.css / shouqianba.css
├─ content/
│  ├─ _template.yaml          内容模板（不会被 --all 渲染）
│  ├─ examples/               4 个通用示例内容
│  └─ shouqianba/             收钱吧硬件家族实战内容
├─ briefs/
│  ├─ _template.yaml          需求卡模板（Brief v2：策略/受众洞察/证据/语气/合规）
│  └─ *.yaml                  示例需求卡
├─ references/
│  ├─ _template.yaml          参考研究模板
│  └─ *.yaml                  参考条目；图片放 assets/references/（默认不提交）
├─ feedback/
│  ├─ _template.yaml          老板反馈/决策记录模板
│  ├─ _design-review.yaml     交付前 10 项设计复核模板
│  └─ taste-profile.md        老板偏好档
├─ render/
│  ├─ render.mjs              渲染 + 质检 + 归档 + 交付包
│  ├─ concept.mjs             方向稿生成器（A/B/C + 对比板）
│  ├─ reference.mjs           参考研究板（可选 --capture 截图）
│  ├─ review.mjs              交付前机械复核（brief/成品/二维码/资产分辨率）
│  ├─ doctor.mjs              环境体检
│  ├─ quickstart.mjs          一键体检 + 全部示例
│  ├─ browser.mjs             跨平台 Chrome/Edge 查找
│  ├─ build-gallery.py        可选：生成示例总览图
│  └─ vendor/                 离线依赖（Mustache、js-yaml、qrcode、jsQR、pngjs、jpeg-js encoder）
├─ docs/                      工作流、许愿、设计规范、检查清单、设计评分表、参考研究、投放说明、反馈词表、社区参考、AI 操作手册
└─ out/                       成品；out/concepts/ 是方向稿；out/references/ 是参考板；.work 是临时文件
```

## 命令行用法

```powershell
# 渲染一个内容
node render/render.mjs content/examples/reading-club.yaml

# 先出 3 个方向稿（A/B/C + 预览 + 对比板）
node render/concept.mjs content/examples/reading-club.yaml

# 16:9 产品家族方向稿
node render/concept.mjs content/shouqianba/hardware-family.yaml

# 指定方向稿尺寸
node render/concept.mjs content/examples/reading-club.yaml --format moments

# 渲染并生成交付包（JPEG + README + manifest）
node render/render.mjs content/examples/reading-club.yaml --pack

# 渲染 content/ 下所有 YAML
node render/render.mjs --all

# 只出指定尺寸
node render/render.mjs content/examples/reading-club.yaml --formats xiaohongshu,square

# 有警告也按失败处理
node render/render.mjs --all --strict

# 环境体检 / 一键体检 + 全部示例
node render/doctor.mjs
node render/quickstart.mjs

# 参考研究板（可选：--capture 自动截页面顶部）
node render/reference.mjs references/shouqianba-hardware.yaml
node render/reference.mjs references/shouqianba-hardware.yaml --capture

# 交付前机械复核（处理 review-auto.md 里的问题）
node render/review.mjs content/examples/reading-club.yaml --strict
```

需要 Node.js 18+。如果 `node` 不在 PATH，请先安装 Node.js 或把 `node` 加入 PATH；`poster.cmd` 在找不到 Node 时会提示。

可用选项：`--all`、`--formats`、`--out`、`--strict`、`--pack`、`--keep-html`、`--no-qr-check`、`--browser`、`--help`。

每次渲染会在 `out/<日期>_<id>_v<版本>/` 下留下：

```text
<id>-<format>.png      无损原图
brief.yaml             当次使用的需求卡（如果提供了 brief）
content.yaml           当次使用的内容
manifest.json          尺寸 / 字节 / sha256 / 二维码校验 / 质检结果
review-auto.md         review.mjs 生成的机械复核报告（运行时生成，不提交）
delivery/              --pack 时生成
  ├─ web/<id>-<format>.jpg
  ├─ README.txt
  └─ manifest.json
```

## 关键设计

- **先做商业判断，再做视觉**：Brief v2 把商业问题、受众洞察、核心主张、创意概念、支持证据、品牌语气、合规声明先固定下来；设计不是从“好看”开始。
- **先看参考，不直接抄**：参考板要求每个来源写清“借鉴/避免”，只借方法；第三方图片默认不提交，采用前确认授权。
- **把专业设计师的流程拆成三段**：先 brief（要解决什么），再方向（老板选 A/B/C），最后精修；不再一上来就排版。
- **让老板做选择，而不是让小白解释设计**：A/B/C 三个方向 + 预览（手机 360px / family 16:9），老板不用懂术语也能选。
- **机械复核 + 视觉评分**：`review.mjs` 查能自动查的；10 项评分表逼 Agent 真的看图判断，而不是只看“没报错”。
- **反馈进入系统**：每次选择/否决都记到 `feedback/`，慢慢形成品牌库和老板偏好档。
- **模板锁定版式，内容只负责变量**：日期、地点、二维码、配图等变化不会破坏视觉结构。
- **UI 上的“傻瓜”来自底层的标准化**：模板、风格包、尺寸预设、校验规则先准备好，使用时就只剩一句话。
- **二维码会被回读校验**：渲染后用 jsQR 从 PNG 里解码，和填写的 `qrData` 比对；不通过就不算完成。
- **标题自动适配 + 布局质检**：标题过长时 JS 会逐步缩小字号；缩到最小仍超行、区块重叠、内容出画布或图片加载失败会直接失败。
- **成品像素质检**：从 PNG 检查非空白与底部 24px 净空，防止“尺寸对了但内容被裁掉”。
- **主题对比度检查**：按 WCAG 相对亮度检查主题色，低于阈值会警告。
- **成品可追溯**：每张图对应一个内容 YAML、一次渲染记录和一份 manifest；manifest 含字节数与 sha256。
- **字体授权干净**：使用 SIL OFL 开源字体，详细来源见 [assets/fonts/README.md](assets/fonts/README.md)。

## 当前边界

- 只覆盖**线上社媒**尺寸；印刷用的 CMYK、出血、300dpi 适配尚未加入。
- 尚未提供公众号首图 2.35:1 等超宽尺寸模板。
- 图片只支持本地文件；不自动抓取或生成照片。需要配图时，把图片放到 `assets/images/` 再在内容里引用。
- 自动检查覆盖尺寸、二维码、DOM 布局、像素质检、对比度、广告法/占位符提示；错别字、信息正确性、平台 UI 遮挡和视觉平衡仍需要人工/目检确认。
- 方向稿已有 360px 手机预览；`family` 使用 16:9 横版预览。还不是完整的“平台信息流模拟”；也没有浏览器内可编辑 HTML 和场景推荐脚本。
- 版式的结构性调整建议改模板或主题，而不是在单张内容上堆一次性样式。

## 下一步（建议按需扩展）

1. 定下你的品牌风格包（主色、字体、logo 位置），把示例替换成正式资产。
2. 用 1–2 个真实需求跑一遍：brief → A/B/C 方向 → 老板选 → 精修 → 交付。
3. 把每次选择和否决记到 `feedback/`，形成“老板偏好档”；再据此调整默认模板/主题。
4. 按需加入：场景包、公众号首图、A4/A3 印刷、报名表单字段、批量替换（同一版式换多场活动）。
5. 如果以后需要，按 [docs/community-references.md](docs/community-references.md) 的候选接入可编辑 HTML 或场景推荐。

## 社区参考

这套工作流的质检与交付设计主要参考了两个开源项目（均为 MIT）：

- [duduhaibao](https://github.com/Shine8592/duduhaibao)：渲染后非空白/底部净空检查、对比度、JPEG 交付包与 manifest 字段。
- [luobo-design](https://github.com/zhouwei713/luobo-design)：DOM 溢出/重叠检查、广告法与占位符提示、编辑器与投放前预览思路；方向稿里的 360px 手机预览也借鉴了它的 preview-feed 思路。

另外评估了 [ai-poster-skill](https://github.com/ku610944-art/ai-poster-skill)、[poster-maker](https://github.com/dabodamjan/poster-maker)、[Satori](https://github.com/vercel/satori)、[modern-screenshot](https://github.com/qq15725/modern-screenshot) 等。完整对比、授权说明和“没抄的原因”见 [docs/community-references.md](docs/community-references.md)。

---

**工作原则**：同一个版式只搭一次；内容用配置替换；出图必须过校验；每次返工的经验补回模板或清单。
