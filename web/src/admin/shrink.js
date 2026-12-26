// 서버는 사진 한 장을 8MB까지 받아요. 그보다 큰 사진(예: 아주 긴 상세 이미지 PNG)은
// 올리기 전에 브라우저에서 JPG로 줄여 줘요. 줄일 필요가 없으면 파일을 그대로 돌려줘요.
export const UPLOAD_LIMIT = 7.5 * 1024 * 1024; // 서버 한도(8MB)보다 조금 여유 있게

export async function shrinkIfBig(file) {
  if (file.size <= UPLOAD_LIMIT || file.type === 'image/gif') return file;
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { return file; }
  try {
    const maxSide = 12000; // 아주 긴 이미지도 통째로 둘 수 있게
    const maxPixels = 16e6; // 휴대폰 브라우저의 그림판 한도 안쪽
    let scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height), Math.sqrt(maxPixels / (bmp.width * bmp.height)));
    for (let i = 0; i < 4; i++) {
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.drawImage(bmp, 0, 0, w, h);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', i === 0 ? 0.9 : 0.8));
      if (blob && blob.size <= UPLOAD_LIMIT) {
        return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
      }
      scale *= 0.8;
    }
    return file; // 그래도 크면 그대로 보내요. 서버가 "8MB를 넘어요"라고 알려 줘요.
  } finally {
    bmp.close?.();
  }
}

// 손님 후기 사진: 폰으로 찍은 큰 사진은 긴 변 1600px 이하 JPG 로 줄여서 올려요. (서버 한도 5MB)
export const REVIEW_PHOTO_LIMIT = 4.5 * 1024 * 1024;
export async function prepareReviewPhoto(file) {
  if (file.type === 'image/gif') throw new Error('GIF 는 올릴 수 없어요. JPG, PNG, WEBP 사진을 골라 주세요.');
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { return file; }
  try {
    const maxSide = 1600;
    const big = Math.max(bmp.width, bmp.height) > maxSide;
    if (!big && file.size <= 1.5 * 1024 * 1024) return file;
    let scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    for (let i = 0; i < 4; i++) {
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.drawImage(bmp, 0, 0, w, h);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', i === 0 ? 0.86 : 0.75));
      if (blob && blob.size <= REVIEW_PHOTO_LIMIT) return new File([blob], 'review.jpg', { type: 'image/jpeg' });
      scale *= 0.8;
    }
    return file;
  } finally {
    bmp.close?.();
  }
}
