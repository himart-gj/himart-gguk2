import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export const HIGH_DPI_PIXEL_RATIO = 3.8;

export async function waitForPrintFontsAndPaint(rootEl?: HTMLElement | null): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // ignore
  }

  if (rootEl) {
    const imgs = Array.from(rootEl.querySelectorAll('img')) as HTMLImageElement[];
    if (imgs.length > 0) {
      await Promise.all(
        imgs.map(async (img) => {
          try {
            if (!img.complete) {
              await new Promise<void>((resolve) => {
                const done = () => resolve();
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
                setTimeout(done, 1800);
              });
            }
            if (typeof img.decode === 'function') {
              await img.decode().catch(() => {});
            }
          } catch {
            // ignore
          }
        })
      );
    }
  }

  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
  await new Promise((resolve) => setTimeout(resolve, 70));
}

export async function exportNodeToHighDpiA4Pdf(
  targetNode: HTMLElement,
  fileName: string,
  options?: {
    fixedWidth?: number;
    pixelRatio?: number;
  }
): Promise<void> {
  await waitForPrintFontsAndPaint(targetNode);

  const pixelRatio = options?.pixelRatio ?? HIGH_DPI_PIXEL_RATIO;
  const prevCssText = targetNode.style.cssText;
  const fixedW = options?.fixedWidth ?? 920;

  // 모바일 뷰포트에서도 A4 데스크톱(920px) 정밀 레이아웃으로 고해상도 캡처
  targetNode.style.width = `${fixedW}px`;
  targetNode.style.minWidth = `${fixedW}px`;
  targetNode.style.maxWidth = `${fixedW}px`;
  targetNode.style.transform = 'none';

  try {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve())
    );
    const exportW = fixedW;
    const exportH = Math.max(
      640,
      targetNode.scrollHeight || targetNode.offsetHeight || 960
    );

    const dataUrl = await toPng(targetNode, {
      quality: 1,
      pixelRatio,
      backgroundColor: '#ffffff',
      width: exportW,
      height: exportH,
      cacheBust: true,
      style: {
        transform: 'none',
        boxShadow: 'none',
      },
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageW = pdf.internal.pageSize.getWidth(); // 210mm
    const pageH = pdf.internal.pageSize.getHeight(); // 297mm
    const margin = 5.5;
    const usableW = pageW - margin * 2; // 199mm
    const usableH = pageH - margin * 2; // 286mm
    const naturalH = (exportH / exportW) * usableW;

    if (naturalH <= usableH) {
      pdf.addImage(dataUrl, 'PNG', margin, margin, usableW, naturalH, undefined, 'FAST');
    } else if (naturalH <= usableH * 1.24) {
      // 1페이지보다 약간 긴 제안서는 여백 손실 없이 A4 1장에 선명하게 맞춤
      const fitRatio = usableH / naturalH;
      const drawW = usableW * fitRatio;
      const drawX = (pageW - drawW) / 2;
      pdf.addImage(dataUrl, 'PNG', drawX, margin, drawW, usableH, undefined, 'FAST');
    } else {
      // 다품목 장문 제안서는 400+ DPI 캔버스 슬라이싱으로 다중 A4 페이지 분할
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = dataUrl;
      });

      const pxPerMm = img.width / usableW;
      const slicePxH = Math.floor(usableH * pxPerMm);
      let offsetY = 0;
      let pageIndex = 0;

      while (offsetY < img.height - 4) {
        if (pageIndex > 0) pdf.addPage();
        const curSlicePxH = Math.min(slicePxH, img.height - offsetY);
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = curSlicePxH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(
            img,
            0,
            offsetY,
            img.width,
            curSlicePxH,
            0,
            0,
            img.width,
            curSlicePxH
          );
          const sliceUrl = canvas.toDataURL('image/png');
          const curMmH = curSlicePxH / pxPerMm;
          pdf.addImage(sliceUrl, 'PNG', margin, margin, usableW, curMmH, undefined, 'FAST');
        }
        offsetY += curSlicePxH;
        pageIndex++;
      }
    }

    pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
  } finally {
    targetNode.style.cssText = prevCssText;
  }
}
