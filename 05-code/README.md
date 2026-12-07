# 05-网页代码 · 运行说明

## 目录

```
index.html          单页入口（4 个 section）
css/style.css       设计变量、版式、动效、响应式
js/art-data.js      25 幅 SVG 的内嵌数据（由 tools/gen_art.py 生成，勿手改）
js/app.js           状态机、Canvas 合成、音效、滚动、分享
assets/img/01.svg   25 幅矢量插画（01—25，ASCII 命名）
assets/img/poster.png  海报 PNG（手机长按/下载用）
```

## 运行

**离线**：双击 `index.html`。Chrome / Edge / Safari 均可；`file://` 下 Canvas 导出正常。

**本地服务器**：

```bash
cd 05-网页代码
python -m http.server 8000
# 打开 http://localhost:8000
```

**微信 / 手机**：部署到 HTTPS 静态托管（GitHub Pages、阿里云 OSS、腾讯云 COS），发链接。

## 交互清单

| 位置 | 操作 | 结果 |
|---|---|---|
| 顶栏 | 点音量图标 | 开启/关闭陶埙音效（默认关） |
| 图鉴 | 点卡片 / Enter / Space | 3D 翻面看知识 |
| 图鉴背面 | 点「请这一尊」 | 写入流派并跳到请猫屏 |
| 请猫 | 选流派 / 釉色 | 画布实时重绘 |
| 请猫 | 输入心愿（≤12 字） | 文字实时写到八卦牌 |
| 请猫 | 点开光 | 1.6s 动效后弹出结果面板 |
| 结果 | 保存图片 | 下载 PNG；iOS 可长按 |
| 归宿 | 分享给朋友 | 系统分享；不支持则复制链接 |

## 修改约定

1. 换图只改 `assets/img/01—25`，**不要改文件名**，否则 Canvas 找不到底图。
2. 改完图要同步 `04-成品图/` 里的中文名副本。
3. 牌面坐标 `(400, 820)` 是唯一真值；底图改版必须同步 `app.js` 的 `drawTracked` 调用。
4. 改完跑一次 `python tools/check.py`，确认 0 缺失资源、25/25 SVG 可渲染。

## 已知限制

- 真机（微信 / iOS / Android）尚未实测，测试清单见 `06-过程记录/测试与自检记录.docx`。
- 未接微信 JSSDK，分享走系统分享 / 复制链接。
- 首屏约 300KB，其中 245KB 是 25 幅 SVG 的内嵌数据；弱网可拆分为 4 个 JS 分片。
