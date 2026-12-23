# Aula Español · 西语精听素材库（正式版）

正式版基于 `sample/preview` 分支（含提交 `2d480055dde3d9efc6bebbce92fd892ad190cfa9` 的逐句跳转修复）及本机完整视频制作，保留 A2-002、B2-002 全部视频、字幕时间码、词汇语法笔记与全部功能：

- 素材卡片、搜索、等级与主题筛选、学习指南、素材收藏、播放进度
- 双语 / 仅西语 / 仅中文 / 隐藏字幕、倍速、单句循环、点击字幕精确跳转
- 挖空听写：选句播放、隐藏西语词、输入检查、查看正确答案、重听、下一句、错题入账
- 单词收藏：字幕选词 / 整句、词汇笔记收藏与取消收藏
- 复习中心：收藏单词与听写错题、逐条复习卡片、掌握状态与复习进度、数据导出 / 导入

## 配色

暖白背景 `#FAF8F4`、白色卡片 `#FFFFFF`、主要按钮西班牙红 `#B92332`、金黄 `#F2C14E`（高亮与进度）、正文深灰 `#28323C`。

## 视频与自有域名配置

`config.js` 预留部署配置：

- `mediaBase`：视频基础路径，默认 `''`（同目录相对路径 `assets/<编号>/video.mp4`）；使用独立 CDN 时可填写 CDN 前缀。
- `mediaFallbackBase`：备用媒体前缀，默认留空。
- `storagePrefix`：localStorage 前缀，默认 `aula-prod-`，用于隔离同一域名下的不同部署。

**推荐托管**：支持 HTTP Range（`Accept-Ranges: bytes`）的静态托管，如对象存储 + CDN、Nginx、Caddy、Cloudflare Pages 等。此类托管可边下边播、直接跳转到任意时间点，无需整段下载。

**兼容方案**：若托管不返回 Range（例如某些代理网关对视频返回 200 全量），播放器检测到 `video.seekable` 不包含目标时间时，自动完整拉取本期 MP4 并转为 Blob URL 再跳转，保证逐句跳转仍可用；首次跳转需等待整段视频下载完成（A2 约 9.3 MB，B2 约 98 MB）。

## GitHub 分支同步

正式版独立分支为 `release/v1`（基于 `sample/preview`）。`main` 与 GitHub Pages 原站保持不变。

若从仓库内的 `.bin` 分片重建完整 MP4，可运行：

```bash
node build-videos.mjs
```
