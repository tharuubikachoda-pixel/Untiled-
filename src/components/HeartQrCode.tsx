import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface HeartQrCodeProps {
  url: string;
  recipientName: string;
  size?: 'sm' | 'md';
}

// Decorative pixelated heart mosaic cells around the scannable QR core
const HEART_MOSAIC_CELLS: ReadonlyArray<[number, number]> = [
  // Left lobe top
  [5, 2], [6, 2], [7, 2], [8, 2],
  [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3],
  [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4],
  // Right lobe top
  [14, 2], [15, 2], [16, 2], [17, 2],
  [13, 3], [14, 3], [15, 3], [16, 3], [17, 3], [18, 3],
  [12, 4], [13, 4], [14, 4], [15, 4], [16, 4], [17, 4], [18, 4], [19, 4],
  // Left wing
  [2, 6], [3, 6], [4, 6],
  [2, 7], [3, 7], [4, 7],
  [2, 8], [3, 8], [4, 8],
  [3, 9], [4, 9],
  [3, 10], [4, 10],
  [4, 11],
  // Right wing
  [18, 6], [19, 6], [20, 6],
  [18, 7], [19, 7], [20, 7],
  [18, 8], [19, 8], [20, 8],
  [18, 9], [19, 9],
  [18, 10], [19, 10],
  [18, 11],
  // Bottom tip
  [6, 17], [7, 17], [8, 17], [9, 17], [10, 17], [11, 17], [12, 17], [13, 17], [14, 17], [15, 17], [16, 17],
  [7, 18], [8, 18], [9, 18], [10, 18], [11, 18], [12, 18], [13, 18], [14, 18], [15, 18],
  [8, 19], [9, 19], [10, 19], [11, 19], [12, 19], [13, 19], [14, 19],
  [9, 20], [10, 20], [11, 20], [12, 20], [13, 20],
  [10, 21], [11, 21], [12, 21],
  [11, 22],
];

export function HeartQrCode({ url, recipientName, size = 'md' }: HeartQrCodeProps) {
  const [qrSvgData, setQrSvgData] = useState<{
    modules: boolean[][];
    size: number;
  } | null>(null);

  useEffect(() => {
    if (!url) return;
    try {
      const qr = QRCode.create(url, { errorCorrectionLevel: 'H' });
      const dim = qr.modules.size;
      const matrix: boolean[][] = [];
      for (let r = 0; r < dim; r += 1) {
        const row: boolean[][] extends never ? never : boolean[] = [];
        for (let c = 0; c < dim; c += 1) {
          row.push(Boolean(qr.modules.get(r, c)));
        }
        matrix.push(row);
      }
      setQrSvgData({ modules: matrix, size: dim });
    } catch {
      setQrSvgData(null);
    }
  }, [url]);

  const handleDownloadPng = () => {
    if (!qrSvgData) return;
    const canvas = document.createElement('canvas');
    const outSize = 720;
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outSize, outSize);

    // Draw pixelated pink heart mosaic surrounding the QR core
    const gridOriginX = 96;
    const gridOriginY = 72;
    const mosaicCell = 23;
    ctx.fillStyle = '#E14981';
    for (const [gx, gy] of HEART_MOSAIC_CELLS) {
      if ((gx + gy) % 3 !== 0 || gy <= 4 || gy >= 18) {
        ctx.fillRect(
          gridOriginX + gx * mosaicCell,
          gridOriginY + gy * mosaicCell,
          mosaicCell - 2,
          mosaicCell - 2
        );
      }
    }

    // White quiet zone + crisp pink QR matrix
    const qrBoxSize = 276;
    const startX = (outSize - qrBoxSize) / 2;
    const startY = (outSize - qrBoxSize) / 2 - 22;
    const cell = qrBoxSize / qrSvgData.size;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(startX - 14, startY - 14, qrBoxSize + 28, qrBoxSize + 28);

    ctx.fillStyle = '#DB2777';
    for (let r = 0; r < qrSvgData.size; r += 1) {
      for (let c = 0; c < qrSvgData.size; c += 1) {
        if (qrSvgData.modules[r][c]) {
          ctx.fillRect(
            startX + c * cell,
            startY + r * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }

    ctx.fillStyle = '#9D174D';
    ctx.font = '600 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Happy Birthday, ${recipientName}! Open when alone`, outSize / 2, outSize - 40);

    const link = document.createElement('a');
    link.download = `birthday-heart-qr-${recipientName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'wish'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  if (!qrSvgData) return null;

  const pad = 2;
  const viewDim = qrSvgData.size + pad * 2;
  const boxClass = size === 'sm' ? 'w-44 h-44' : 'w-48 h-48';

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className={`relative ${boxClass} flex items-center justify-center bg-white rounded-2xl border border-[#FBCFE8] p-2.5 shadow-sm`}
        aria-label={`Scannable pink heart QR code for ${recipientName}`}
      >
        <svg viewBox="0 0 230 230" className="w-full h-full">
          {/* Pixelated pink heart silhouette mosaic */}
          <g fill="#E14981">
            {HEART_MOSAIC_CELLS.map(([gx, gy], idx) => (
              <rect
                key={idx}
                x={12 + gx * 9}
                y={10 + gy * 9}
                width="7.8"
                height="7.8"
                rx="1"
                opacity={(gx + gy) % 4 === 0 ? 0.72 : 0.95}
              />
            ))}
          </g>

          {/* Crisp scannable QR core inside the heart */}
          <g transform="translate(61, 56)">
            <rect x="-5" y="-5" width="118" height="118" rx="4" fill="#FFFFFF" />
            <svg x="0" y="0" width="108" height="108" viewBox={`0 0 ${viewDim} ${viewDim}`}>
              {qrSvgData.modules.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + pad}
                      y={r + pad}
                      width="1.05"
                      height="1.05"
                      fill="#DB2777"
                    />
                  ) : null
                )
              )}
            </svg>
          </g>
        </svg>
      </div>

      <button
        type="button"
        onClick={handleDownloadPng}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#FCE7F3] text-[#9D174D] border border-[#FBCFE8] rounded-lg hover:bg-[#FBCFE8]/70 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Download Heart QR</span>
      </button>
    </div>
  );
}
