
// Add VibeHub watermark + remove TikTok watermark
export function getWatermarkRemoverStyle() {
  return "object-cover scale-[1.08] translate-y-[-2%] translate-x-[-1%]"
}

export async function addVibeHubWatermark(videoBlob) {
  return new File([videoBlob], vibehub_${Date.now()}.mp4, { type: 'video/mp4' })
}