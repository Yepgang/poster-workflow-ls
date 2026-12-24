# 字体说明

本目录内置三套可商用开源字体（SIL Open Font License 1.1），由 Fontsource 分发的 woff2 文件：

| 字体 | 用途 | 版本 | 来源包 |
|---|---|---|---|
| Noto Sans SC（思源黑体） | 正文、标题、数字 | 5.3.2 | `@fontsource/noto-sans-sc` |
| Noto Serif SC（思源宋体） | 金句、引用类主标题 | 5.3.2 | `@fontsource/noto-serif-sc` |
| ZCOOL KuaiLe（站酷快乐体） | 装饰字、序号、艺术字 | 5.3.1 | `@fontsource/zcool-kuaile` |

当前已下载的字重：

- Noto Sans SC：400 / 500 / 700 / 900
- Noto Serif SC：600 / 700
- ZCOOL KuaiLe：400

每个字重分为 `latin`（拉丁字母与常用标点）和 `chinese-simplified`（简体中文）两个 woff2 文件，由 `templates/base.css` 中的 `@font-face` 和 `unicode-range` 自动拼接。

## 授权

三套字体均采用 SIL Open Font License 1.1，可用于商业设计。分发或再发布时请保留原始授权文本，不要单独出售字体文件本身。授权文本已放在 `assets/fonts/licenses/`，也可从对应 npm 包根目录的 `LICENSE` 获取，或访问：

- https://fontsource.org/fonts/noto-sans-sc
- https://fontsource.org/fonts/noto-serif-sc
- https://fontsource.org/fonts/zcool-kuaile

## 增补字体

如需增加字重，把 woff2 放进本目录，在 `templates/base.css` 里按同样格式补 `@font-face`。如果新增中文字体，请确认其商用授权。
