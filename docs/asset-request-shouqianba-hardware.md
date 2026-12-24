# 收钱吧硬件家族：高清产品图需求清单

用途：清掉 `review.mjs` 的分辨率警告，并为后续印刷/大幅面物料做准备。当前屏幕版可用，但不建议把 160px 导航图直接用于正式印刷。

## 最紧急：3 张官网缩略图

| 产品 | 当前文件 | 当前尺寸 | 建议短边 | 说明 |
|---|---|---|---|---|
| 智能POS | `assets/images/products/sqb-smart-pos.png` | 96×180 | ≥ 2000px | 官网只找到导航缩略图 |
| 扫码王5代 | `assets/images/products/sqb-qr-master.png` | 95×182 | ≥ 2000px | 官网只找到导航缩略图 |
| 收钱音箱 | `assets/images/products/sqb-speaker.png` | 122×180 | ≥ 2000px | 官网只找到导航缩略图 |

屏幕版最低目标：短边 ≥ 600px（`review.mjs` 当前按 220px 报警；600px 更稳）。印刷目标：短边 ≥ 2000px，或提供产品渲染源文件。

## 其余产品：印刷前建议一并补

| 产品 | 当前文件 | 当前尺寸 |
|---|---|---|
| 收银机（双屏） | `assets/images/products/sqb-dual-screen-cashier.png` | 375×413 |
| 收银称重一体机 | `assets/images/products/sqb-scale-lifestyle.png` | 292×435 |
| 小白盒全能王 | `assets/images/products/sqb-minibox.png` | 305×313 |
| 云打印机P5 | `assets/images/products/sqb-cloud-printer-hi.png` | 263×280 |
| 扫码枪 | `assets/images/products/sqb-scanner-gun.png` | 227×320 |

如果后面要印刷，建议这 8 款都补高分辨率原图或官方 3D 渲染图，而不仅是 3 张。

## 文件要求

- 透明底 PNG 优先；或官方 3D 渲染源文件（PSD/AI/Blender 等）。
- RGB；长边建议 2000–4000px；不要拉伸或改产品颜色。
- 保持同一套产品的角度、光源、留白一致；不要用 AI 生成/超分图当正式产品图。
- 文件名沿用现有产品 slug，例如 `sqb-smart-pos-hires.png`；原始文件放 `assets/images/products/source/` 或内部素材库。
- 同时确认：截图里的黑色大屏、白色小屏是否为独立 SKU；如果是，需要各自的产品名和图片。

## 交付后怎么验证

把新文件替换进 `content/shouqianba/hardware-family.yaml` 的 `products[].image`，然后运行：

```powershell
node render/render.mjs content/shouqianba/hardware-family.yaml --strict --pack
node render/review.mjs content/shouqianba/hardware-family.yaml --strict
node render/concept.mjs content/shouqianba/hardware-family.yaml
```

`review.mjs` 不再提示分辨率，才算素材项通过。
