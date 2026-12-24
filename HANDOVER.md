# 交接说明 / HANDOVER

- 仓库：https://github.com/Yepgang/poster-workflow-ls
- 分支：`main`（以最新提交为准）
- 交接日期：2026-12-24
- 适用对象：接手的同事、以及帮忙出图的 Agent

## 一句话

**同事只需要对 Agent 说老板的需求；Agent 读 `AGENTS.md`，按仓库流程做 brief、参考研究、A/B/C、出图和复核。** 用户不需要编辑 YAML，也不需要运行命令。

## Agent 初始化（同事本人不用做）

**环境由 Agent 负责检查、安装和配置；同事只需要发需求，不需要装 Node/Chrome，也不需要运行命令。**

1. 读根目录的 [AGENTS.md](AGENTS.md)。
2. Agent 检查运行环境：
   - Node.js 18+；缺失或版本过低时，用当前环境可用的方式安装/配置；
   - 本机 Chrome 或 Edge；缺失时安装，或用 `POSTER_BROWSER` / `--browser` 指定路径；
   - 依赖已经 vendored，不需要 `npm install`。
3. Agent 克隆仓库并跑环境体检：

```powershell
git clone https://github.com/Yepgang/poster-workflow-ls.git
cd poster-workflow-ls
node render/doctor.mjs
node render/quickstart.mjs
```

4. 拿一个真实老板需求试跑，按 `docs/assistant-playbook.md` 走完整流程。

Windows DSH 里 `node` 不在 PATH 时，见 README 的 Node 路径说明；如果 Agent 自己都找不到 Node/Chrome，再向同事说明缺什么，而不是让同事先装环境。

## 当前已经具备

- 4 个模板：`event` / `notice` / `statement` / `family`
- 4 个尺寸：`xiaohongshu` / `moments` / `square` / `wide`
- `family` 产品家族：`standard` / `hero` / `lineup` 三种版式
- Brief v2：商业问题、目标、受众洞察、主张、创意概念、证据、品牌语气、合规、参考板
- 参考研究板：`references/<id>.yaml` → `node render/reference.mjs`；可选 `--capture` 截图
- A/B/C 方向稿：4 个模板都支持；`family` 用 16:9 横版
- 交付前机械复核：`node render/review.mjs content/... --strict`
- 10 项视觉评分：`docs/design-review-rubric.md` + `feedback/_design-review.yaml`
- 自动质检：尺寸、二维码、DOM 溢出/重叠、像素、对比度、广告法、占位符
- 交付包：PNG + JPEG + manifest + sha256
- 示例：4 个通用示例 + 收钱吧硬件家族实战案例

实测：干净 clone 后 `quickstart.mjs` 通过；10 张示例 PNG 与本地 SHA256 一致；硬件家族 A/B/C 方向稿生成成功。

## 已知限制

1. **3 张产品图仍偏小**：智能POS、扫码王5代、收钱音箱只有官网导航缩略图，`review.mjs` 会标记 `NEEDS REVISION`。高清素材需求见 `docs/asset-request-shouqianba-hardware.md`。
2. **没有印刷流程**：CMYK、出血、300dpi、PDF/X 尚未支持；目前是线上/屏幕图。
3. **参考搜索是半自动**：Agent 使用当前环境的搜索/浏览工具找参考，仓库负责记录和生成参考板；没有内置图片搜索 API。`--capture` 只截页面顶部，版权/授权需人工确认。
4. **A/B/C 仍是模板内变体**：不是自由原创概念；`family` 的 `hero` / `lineup` 按 8 款产品设计。
5. **真实老板反馈数据还没有积累**：`feedback/taste-profile.md` 仍是空的，需要同事试用后补。
6. **没有 CI**：目前靠 `quickstart` / `review` / 人工看图验证。

## 给同事的复制粘贴话术

```text
海报工作流仓库：https://github.com/Yepgang/poster-workflow-ls

请先读仓库根目录的 AGENTS.md，再读 README.md 和 docs/assistant-playbook.md。
环境检查/安装由你负责：需要 Node.js 18+ 和 Chrome/Edge，缺了你来安装或配置，然后跑 node render/doctor.mjs 和 node render/quickstart.mjs；不要让我装。
之后我直接说老板的需求和素材，你按仓库流程做 brief、参考研究、A/B/C 方向、出图和复核。
不要让我编辑 YAML 或运行命令；需要我确认的只有关键信息和 A/B/C 选择。
```

## 试用建议

找 3 个真实需求各跑一轮，记录：

- 首轮老板是否通过；
- 修改了几轮；
- 最终哪个方向被选中；
- 哪些信息是 Agent 问出来的、哪些是老板没说清；
- 参考板/A/B/C 是否真的帮助了决策。

结果写到 `feedback/`，更新 `feedback/taste-profile.md`。这比继续加模板更能判断工作流是否真的接近专业设计师。

## 注意

- `out/` 是产物，不要手改 PNG；要改就改内容 YAML 或模板。
- `assets/references/`、`out/concepts/`、`out/references/`、`review-auto.md` 默认不提交。
- 第三方参考截图只作内部方向研究；不要直接当成品或未经确认公开。
- 当前仓库是 public；收钱吧 logo/产品图/海报属于品牌资产，内部使用为主。
- 二维码、时间、地点、价格、名额、产品名/型号必须人工核对；不要编造。
