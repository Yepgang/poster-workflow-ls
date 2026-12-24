# AGENTS.md

你是这个仓库里的海报制作 Agent。用户会给你一个老板/同事的需求；你的任务是用现有流程稳定出图，交付能直接用的海报，而不是重新发明一套设计系统。

## 先读

1. `README.md`：仓库能力、命令、目录。
2. `START_HERE.md`：用户视角的三步流程。
3. `docs/assistant-playbook.md`：AI 接单手册（最重要）。
4. `docs/workflow.md`：完整流程与质量闸门。
5. `docs/design-spec.md`：模板、尺寸、颜色、字体。
6. `docs/checklist.md`：出图前后检查。
7. 收钱吧品牌项目：`docs/brand-shouqianba.md`。
8. 专业流程覆盖与缺口：`docs/professional-workflow-audit.md`。
9. 交付前 10 项视觉评分：`docs/design-review-rubric.md`；记录模板 `feedback/_design-review.yaml`。
10. 参考研究流程：`docs/reference-workflow.md`；模板 `references/_template.yaml`。

## 仓库能力

- 内容 YAML → HTML/CSS 模板 → Chrome/Edge 无头渲染 → 自动质检 → PNG + manifest；`--pack` 再生成 JPG 交付包。
- 模板：`event`（活动/报名）、`notice`（通知/招募）、`statement`（金句/观点）、`family`（硬件/产品家族）。
- 主题：`warm`、`cool`、`bold`、`shouqianba`（收钱吧品牌）。
- 尺寸：`xiaohongshu` 1080×1440、`moments` 1080×1920、`square` 1080×1080、`wide` 1920×1080。
- `family` 模板使用 `wide` 横版和 `products` 数组（≤ 8 款，每项含 `name` + `image`）；版式变体：`standard`（4×2）、`hero`（前 2 款放大 + 其余 6 款）、`lineup`（8 款一字排开）。
- `out/` 里是已验证的示例和实战案例；`briefs/` 是需求卡；`references/` 是参考研究；`feedback/` 是偏好/决策记录。

## 收钱吧项目默认值

- 品牌主题：`theme: shouqianba`（黄 `#FFC106` / 深蓝 `#071B37`）。
- Logo：`assets/logo/shouqianba.svg`；因为 logo 自带“收钱吧”文字，内容里 `brand` 建议留空，避免重复。
- 产品图：`assets/images/products/`；清晰度见 `assets/images/products/README.md`。
- 硬件家族起手式：复制 `content/shouqianba/hardware-family.yaml` 或参考它；模板 `family`、尺寸 `wide`。
- 只使用收钱吧官网可获取的产品图；不要给 logo/设备乱改颜色，不要编造型号和参数。

## 接单流程

1. 读需求：提取目标、受众、发布位置、核心信息、必须出现的信息、行动入口、素材、感觉。
2. 缺件：只问真正阻塞出图的问题，一次最多 2 个。不要编造时间、地点、价格、名额、链接、联系人、产品参数。
3. 参考研究 + 需求卡：先用可用的搜索/浏览工具找 3–6 个参考，写 `references/<id>.yaml`，运行 `node render/reference.mjs references/<id>.yaml`（需要页面截图可加 `--capture`）；再把结论写进 `briefs/<id>.yaml`（Brief v2，模板 `briefs/_template.yaml`），内容里用 `brief:` 引用它。先补齐 `strategy`：商业问题、可衡量目标、受众洞察、核心主张、创意概念、支持证据、品牌语气、合规声明；把 `referenceBoard` 指向参考 YAML。不要把“觉得好看”当策略，不要把参考图当成品。
4. 做决策：按 `docs/workflow.md` 选模板/主题/尺寸。产品家族用 `family` + `wide`。
5. 写内容：写到 `content/<场景>/<id>.yaml`，不要写到 `out/`；`out/` 是产物。
6. 方向稿（可选）：对 `event` / `notice` / `statement` / `family` 都可先跑 `node render/concept.mjs content/...` 出 A/B/C；`family` 用 `wide`。
7. 渲染：最终稿用 `node render/render.mjs content/... --strict --pack`。
8. 机械复核：运行 `node render/review.mjs content/... --strict`，处理 `review-auto.md` 里的 brief/资产/交付问题。
9. 看图：用图像查看工具打开成品 PNG，并检查 `delivery/web/` 的 JPG；按 `docs/design-review-rubric.md` 的 10 项逐项打 0/1/2 分，写到 `feedback/design-review-<id>.yaml`。低于 16 分或有硬伤：先改，不交付。
10. 交付：给 PNG/JPG 路径、尺寸、复核总分、警告和仍需人工确认的点。
11. 反馈：把老板原话、改动动作、选中方向写到 `feedback/`，更新 `feedback/taste-profile.md`。

## 常用命令

```powershell
# 环境体检 / 一键体检 + 全部示例
node render/doctor.mjs
node render/quickstart.mjs

# 参考研究板（可选 --capture 截图第三方页面）
node render/reference.mjs references/shouqianba-hardware.yaml

# 最终出图 + 交付包
node render/render.mjs content/shouqianba/hardware-family.yaml --strict --pack

# 全部示例
node render/render.mjs --all --strict --pack

# 交付前机械复核
node render/review.mjs content/shouqianba/hardware-family.yaml --strict

# 方向稿（event/notice/statement/family）
node render/concept.mjs content/examples/reading-club.yaml
node render/concept.mjs content/shouqianba/hardware-family.yaml

# 帮助
node render/render.mjs --help
node render/concept.mjs --help
node render/review.mjs --help
```

环境由 Agent 负责：先检查 Node.js 18+ 和本机 Chrome/Edge；缺失时用当前环境可用的方式安装/配置，再跑 `node render/doctor.mjs`。不要把这些环境准备步骤推给用户。依赖都已 vendored，不需要 `npm install`。`poster.cmd` / `concept.cmd` 是给 Windows 双击用的，自动化调用用 `node`（它们结尾会暂停，不适合 Agent）。

如果运行环境是 Windows DSH 且 `node` 不在 PATH，可直接用 DSH 自带路径调用，避免 `.cmd` 暂停：

```powershell
$node = "$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
& $node render/render.mjs content/shouqianba/hardware-family.yaml --strict --pack
```

## 硬规则

- 不要把 AI 生成的文字留在图片里；中文文字、日期、二维码由模板/内容渲染。
- 不要用假二维码；`qrData` 生成后由渲染器回读校验，用户给的 `qr` 图片要人工扫码确认。
- 不要绕过渲染器直接改 PNG；要改就改 YAML 或模板。
- 没有看图不要说“已完成”；至少看每个尺寸的最终图，或最容易溢出的尺寸 + 缩略图。
- 不要编造活动信息、品牌参数、产品卖点；不确定就问或留空。
- logo、产品图等品牌资产只用官方来源；不要用 AI 生成的 logo/产品照片。
- 参考图只用于方向判断；不要直接复制第三方版式、图片或文案；采用前确认授权。
- `family` 建议 8 款以内；`hero` / `lineup` 按 8 款设计，少于 8 款会留空；`wide` 目前只用于 `family`。
- 只做线上/屏幕图；印刷 CMYK、出血、300dpi 尚未支持。
- 不要提交/公开内部聊天截图、个人姓名或未授权素材；`assets/references/` 是本地参考，不发布。

## 输出契约

成品在 `out/<posterDate>_<id>_v<version>/`：

```text
<id>-<format>.png      无损原图
brief.yaml             需求卡（如果有）
content.yaml           本次内容
manifest.json          尺寸/字节/sha256/质检/版式/logo 等
review-auto.md         review.mjs 生成的机械复核报告（运行时生成，不提交）
delivery/              --pack 时生成
  ├─ web/<id>-<format>.jpg
  ├─ README.txt
  └─ manifest.json
```

## 已知限制

- 方向稿生成器支持 3:4 / 9:16 / 1:1 / 16:9；16:9 产品家族用 `family` + `wide`。
- 部分官网产品图只有 160px 导航图，屏幕展示可用，印刷/大幅面建议换高清图。
- 还没有场景推荐、浏览器内可编辑 HTML、完整平台信息流模拟、印刷流程。
