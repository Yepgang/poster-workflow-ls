# 社区项目参考与借鉴记录

调研时间：2026-12-24。下面这些项目都在做“用代码/模板批量出海报”，但侧重点不同。我们将其中适合本工作流（本地、离线、Chrome 截图、Node + 少量 vendored 依赖）的部分拿来主义，并保留来源与授权说明。

## 一句话结论

- **最值得先看：** [duduhaibao](https://github.com/Shine8592/duduhaibao) 的“渲染前/后护栏 + 交付包”，[luobo-design](https://github.com/zhouwei713/luobo-design) 的“自动质检 + 编辑器 + 投放前预览”。
- **最值得后续接：** [ai-poster-skill](https://github.com/ku610944-art/ai-poster-skill) 的自包含 HTML 编辑器与分页导出。
- **不建议整套替换：** Satori / Typst / Playwright 方案都很好，但会引入第二套渲染栈；本工作流当前用本机 Chrome 已能覆盖 CSS、字体和二维码，先不换。

## 候选项目对比

| 项目 | 定位 |  Stars（调研时） | 授权 | 对我们最有用的部分 | 本次处理 |
|---|---|---:|---|---|---|
| [duduhaibao](https://github.com/Shine8592/duduhaibao) | 中文优先、Typst 渲染的印刷/社媒海报工具包 | 1 | MIT | 渲染后校验（非空白、底部净空）、WCAG 对比度、二维码回读、同一数据多格式、JPEG 交付包、manifest 记录字节与 sha256 | **已借鉴**：render.mjs 增加渲染后像素检查、对比度检查、manifest 补 sha256/字节数、`--pack` 生成 RGB JPEG 交付包 |
| [luobo-design](https://github.com/zhouwei713/luobo-design) | 面向商家/老师/社区的 Agent 设计技能，物料种类很全 | 123 | MIT | 自动 QA（溢出、重叠、字号下限、对比度、广告法、占位符）、`editor.html` 点字修改、`preview-feed.png` 投放前预览、品牌记忆、海报设计方法 | **已借鉴**：DOM 布局质检、广告法/占位符提示、交付清单与设计纪律；编辑器与 feed 预览列为本项目下一步候选 |
| [ai-poster-skill](https://github.com/ku610944-art/ai-poster-skill) | 生成杂志式信息海报，输出自包含 HTML | 0 | MIT | 浏览器内直接编辑文字/配色/版式、下载 PNG、按小红书比例分页导出 | **暂未接入**：与当前“YAML → 静态 PNG”路线不同，但非常适合作为后续“可编辑版”输出 |
| [poster-maker](https://github.com/dabodamjan/poster-maker) | Claude Code 海报命令，HTML/CSS → Playwright 导出 | 17 | MIT | 2x 高清截图、印刷 PDF、截网站放进设备样机、按物理尺寸输出 | **暂未接入**：当前优先线上社媒；做 A4/印刷时再看 |
| [vercel/satori](https://github.com/vercel/satori) | JSX/HTML 风格布局转 SVG，再由 resvg 转图 | 14k+ | MPL-2.0 | 不启动浏览器的纯 JS 渲染；适合服务端批量出图 | **不替换**：中文字体需要 TTF/OTF/WOFF（不支持 WOFF2），且没有系统字体回退；现有 Chrome 路线改动成本更低 |
| [modern-screenshot](https://github.com/qq15725/modern-screenshot) | 浏览器内 DOM → Canvas/图片 | 2.1k | MIT | 可替代 html2canvas，等待图片与字体，适合做浏览器内编辑器导出 | **备用**：若接 `editor.html`，比自己写 DOM 转图更稳 |
| [html-to-image](https://github.com/bubkoo/html-to-image) | 浏览器内 DOM → 图片 | 7.3k | MIT | 同类方案，生态成熟 | **备用**：同上 |

## 本次实际借鉴的内容

### 1. 渲染后“不是空白图 + 底部净空”检查

来自 duduhaibao 的 `preflight.py` 后检思路：只检查尺寸和二维码还不够，渲染失败、内容被 flex 挤到页面外时，PNG 仍可能“尺寸正确”。现在每次渲染会从成品中取底部两角颜色作为页面底色，统计：

- 墨迹占比低于 0.5%：判定为几乎空白，直接失败；
- 底部 24px 净空带出现超过 0.5% 的异色像素：给出警告，提示检查贴边或被裁切。

阈值可在 `render/render.mjs` 的 `analyzePng()` 中调整。

### 2. DOM 布局质检

来自 luobo-design 的 overflow / overlap 检查，以及 duduhaibao 的“静默裁切要大声报错”原则。`assets/fit.js` 在标题自动缩放后额外检查：

- 标题缩到最小字号仍超出允许行数；
- 主要区块（topbar、headline、hero、points、meta、footer 等）超出画布；
- 主要纵向区块互相重叠；
- 图片加载失败；
- 单行文字超出自身容器（作为警告）。

严重问题会让渲染任务失败，并保留临时 HTML 便于排查；轻微问题进入警告，`--strict` 时按失败处理。

### 3. 对比度、广告法与占位符提示

- 对比度：读取 `templates/themes/<主题>.css` 的色值，按 WCAG 相对亮度计算。正文/次要文字目标 4.5:1，大字号装饰/强调目标 3.0:1。当前三套主题为了过线做了轻微调整：`warm` 的 `--muted` 改为 `#776759`，`cool` 的 `--muted` 改为 `#587170`，`bold` 的 `--accent-strong` 改为 `#EF522E`。
- 广告法：扫描“最好、最佳、顶级、绝对、唯一、100%”等绝对化用语，只提示、不代替人工判断。
- 占位符：扫描 `TODO`、`TBD`、`待补充`、`待定`、`示例数据` 等标记。

### 4. 交付包

来自 duduhaibao 的 `--pack`：渲染出 PNG 只是半成品，还要给平台准备更稳的上传格式。现在：

```powershell
node render/render.mjs --all --pack
```

会在每个成品目录下生成 `delivery/`：

- `web/<id>-<format>.jpg`：RGB JPEG（质量 88），比 PNG 更适合直接上传；
- `README.txt`：尺寸、体积、二维码状态、提示；
- `manifest.json`：PNG 与 JPEG 的字节数、sha256、布局/像素质检结果。

manifest 的字段参考了 duduhaibao 的思路，但按本项目的目录结构重新设计。

### 5. 施工依赖

`render/vendor/jpeg-js-encoder.js` 来自 [jpeg-js](https://github.com/eugeneware/jpeg-js) 的编码器（BSD 风格授权，文件头保留 Adobe 版权说明）。授权全文见 `render/vendor/LICENSE-jpeg-js.txt`。它只负责把 PNG 转成 JPEG，不参与布局。

## 没有直接照搬的部分与原因

- **Typst 渲染（duduhaibao）：** 很优秀，尤其适合印刷与确定性排版；但本工作流已经把 HTML/CSS 模板 + 本机 Chrome 跑通，换成 Typst 需要重写全部模板，不是当前瓶颈。
- **React 编辑器（ai-poster-skill）：** 生成的是自包含 React 页面（约 270KB），要把本项目的 Mustache 模板、字体和图片全部内联才能离线打开；更适合单独做“可编辑导出”功能，不建议塞进默认渲染。
- **Playwright（luobo-design / poster-maker）：** 需要下载 Chromium 与 npm 依赖；当前直接用系统 Chrome/Edge 的 headless 模式，少一层安装和体积。
- **Satori（Vercel）：** 适合无浏览器服务端，但中文字体体积与格式限制明显；我们已经有 Chrome，暂不引入。
- **印刷/CMYK/A4：** 目前目标是线上社媒；平台规格与安全区先写成 [delivery-guide.md](delivery-guide.md)，等需要印刷时再按模板扩展。

## 后续最值得接的三件事

1. **场景推荐脚本**：输入“家长会 / 读书会 / 周末露营”等一句话，输出模板、主题、尺寸建议（参考 duduhaibao 的 `suggest.py` 与 luobo-design 的行业包）。
2. **投放前预览**：手机 360px 预览已经用在方向稿的 `concept-sheet.png` 里（借鉴 luobo-design 的 `preview-feed.png`），`family` 用 16:9 横版预览；下一步可以给单张终稿也生成独立的信息流/手机样机预览。
3. **可编辑输出**：在成品目录附带一个可点字修改的 HTML（参考 luobo-design 的 `editor.html` / ai-poster-skill 的模板），修改后回写 YAML 再重渲染。

## 本次之后（2026-12-24）

在上述借鉴之外，本项目又补齐了专业流程里的“判断层”和“反馈层”：

- `briefs/`：需求卡，先定目标/受众/验收标准，再进内容；
- `references/` + `render/reference.mjs`：参考研究板，记录竞品/风格/品牌参考的“借鉴/避免”，可选 `--capture` 截图；
- `render/concept.mjs`：同一内容出 A/B/C 三个方向，带预览对比板（手机 360px / family 16:9）；`family` 支持标准目录/双主角/家族阅兵；
- 版式变体：event/type、notice/cards、statement/center、family/hero、family/lineup；
- `feedback/` 与 `docs/feedback-lexicon.md`：记录老板选择，把“大气/高级/太满”等原话翻译成设计动作。

这些不是从上面项目照搬的代码，而是把它们的 QA/预览思路和本项目的模板系统组合后的流程层扩展。

## 授权与引用

- duduhaibao：MIT，见其仓库 `LICENSE`。
- luobo-design：MIT，见其仓库 `LICENSE`。
- ai-poster-skill：MIT，见其仓库 `LICENSE`。
- poster-maker：MIT，见其仓库 `LICENSE`。
- jpeg-js：BSD 风格授权，见 `render/vendor/LICENSE-jpeg-js.txt` 与编码器文件头。
- Satori：MPL-2.0；modern-screenshot / html-to-image：MIT。本项目当前未 vendoring 它们的代码。

引用这些项目不代表它们为本项目背书；这里记录的是公开可查的设计思路与授权信息。若后续直接复制某段代码，请把对应版权声明一并放入目标文件或 `render/vendor/` 的 LICENSE 文件。
