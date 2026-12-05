/** Browser only. Shrinks a photo and returns it as base64 JPEG, small enough to send for redesign. */
export async function toJpegBase64(url: string, maxSide = 1280): Promise<string> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

export async function base64ToObjectUrl(data: string, mimeType: string): Promise<string> {
  const blob = await (await fetch(`data:${mimeType};base64,${data}`)).blob();
  return URL.createObjectURL(blob);
}
