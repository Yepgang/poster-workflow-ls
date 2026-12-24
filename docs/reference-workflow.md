# 参考研究与参考板

专业设计师接单前会先看：同类、竞品、品类、品牌、风格。这里把这一步做成一个可执行、可追溯的**半自动流程**：

```text
Agent 检索/浏览 → 写 references/<id>.yaml → 生成参考板 → 写进 brief → 出 A/B/C
```

它不是“自动抓一堆图”：图片来源、授权和质量需要判断；本流程提供的是**记录格式、板子生成和强约束**。

## 1. 找什么

优先找 3–6 个，不要贪多：

- 数量：竞品、品类、同定位品牌；
- 风格：你希望“像谁/不像谁”；
- 品牌：客户自己的官网/历史物料；
- 反面：明确不要做成什么样的参考。

每个参考只记录两件事：**借鉴什么方法、避免什么**。不要把“喜欢”当结论，要写成设计语言。

## 2. 写 YAML

复制 `references/_template.yaml`，写成 `references/<id>.yaml`：

```yaml
id: shouqianba-hardware
title: "收钱吧硬件家族参考研究"
date: "2026-12-24"
version: 1
purpose: "参考美团硬件矩阵的家族化与 Apple 产品页的秩序感，保留收钱吧黑黄识别"
query: "美团收银产品中心 / Apple Mac 产品页 / 收钱吧官网硬件"
items:
  - label: "Apple Mac 产品页"
    role: "风格"
    source: "Apple"
    url: "https://www.apple.com/mac/"
    image: ""
    borrow: "大留白、单一视觉焦点、统一产品摄影"
    avoid: "超长页面节奏和高定价语境，不适合直接搬"
```

字段：

- `label`：参考名；
- `role`：竞品 / 风格 / 品牌 / 品类 / 反面；
- `source`：来源；
- `url`：可追溯链接；
- `image`：可选，本地图片或截图路径；
- `borrow` / `avoid`：具体到方法，不写“高级”“好看”；
- `note`：补充观察。

## 3. 生成参考板

```powershell
# 只使用 YAML 里的本地图片；没有图片的条目显示链接卡
node render/reference.mjs references/<id>.yaml

# 可选：用无头浏览器对没有图片的条目截图
node render/reference.mjs references/<id>.yaml --capture
```

输出在 `out/references/<date>_<id>_v<version>/`：

- `reference-board.png`：参考板；
- `reference-board.html`：可点链接；
- `reference-manifest.json`：来源、图片、提示；
- `README.txt`：给他人的使用说明。

`--capture` 会把页面顶部截图存到 `assets/references/<id>/`，该目录默认不提交 Git。截图只是内部方向参考；不要直接当成品，也不要把第三方图片提交到公开仓库。采用前确认授权。

## 4. 用参考板做决策

不要停在“参考板好看”。把结论写进 brief：

- `strategy.creativeConcept`：一句话创意概念/视觉隐喻；
- `references.liked` / `disliked`：保留/避免什么；
- `referenceBoard`：指向 `references/<id>.yaml`；
- 然后跑 `render/concept.mjs` 出 A/B/C，让老板选。

参考板是**输入**，不是成品。它应该帮助回答：

- 这个行业/品牌的“专业感”由什么构成？
- 哪些版式/色彩/字体/节奏值得借？
- 哪些做法会让它像别家、或者像模板？
- 哪些信息是老板真的需要，而不是参考图里刚好有？

## 5. 已知边界

- 没有内置的图片搜索 API；检索由 Agent 使用当前环境可用的搜索/浏览工具完成。
- `--capture` 只截页面顶部；遇到登录墙、反爬、慢加载可能失败，失败会退回链接卡。
- 参考图版权/商标/肖像权需要在使用前确认。
- 参考板不能替代专业判断；它只是把“看参考”变成有记录、可复核的动作。
