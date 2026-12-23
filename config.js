/* Aula Español 正式版部署配置
 *
 * 自有品牌域名 / 托管迁移说明：
 * 1. 优先选择支持 HTTP Range（Accept-Ranges: bytes）的托管（对象存储 + CDN、Nginx、Caddy、Cloudflare Pages 等），
 *    可直接分段读取视频，逐句跳转无需整段下载。
 * 2. 将本目录整体上传到站点根目录；mediaBase 保持 '' 即按同目录相对路径读取 assets/<编号>/video.mp4。
 * 3. 若视频托管在独立 CDN，可将 mediaBase 设为该前缀，例如 'https://cdn.example.com/aula/'。
 * 4. mediaFallbackBase 仅在首选媒体地址不可用时作为备用前缀，默认留空。
 * 5. storagePrefix 用于隔离同一域名下不同部署的学习数据（localStorage 前缀）。
 *
 * 兼容方案：当托管不支持 Range 导致 video.seekable 为 0–0 时，
 * 播放器自动完整拉取该期 MP4 并转为 Blob URL，确保逐句跳转仍可用。
 */
window.AULA_CONFIG = {
  mediaBase: '',
  mediaFallbackBase: '',
  storagePrefix: 'aula-prod-',
  preferRangeStreaming: true
};
