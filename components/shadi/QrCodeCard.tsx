"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

interface QrCodeCardProps {
  url: string;
  slug: string;
  primaryColor?: string;
  borderColor?: string;
  textColor?: string;
  mutedColor?: string;
  surfaceColor?: string;
  compact?: boolean;
}

export default function QrCodeCard({
  url,
  slug,
  primaryColor = "#0b131e",
  borderColor = "rgba(11,19,30,0.15)",
  textColor = "#111827",
  mutedColor = "#525866",
  surfaceColor = "#ffffff",
  compact = false,
}: QrCodeCardProps) {
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      QRCode.toDataURL(url, { width: 320, margin: 2 }),
      QRCode.toString(url, { type: "svg", margin: 2 }),
    ])
      .then(([dataUrl, svg]) => {
        if (!active) return;
        setPngUrl(dataUrl);
        setSvgMarkup(svg);
      })
      .catch(() => {
        // Leave null if generation fails
      });
    return () => {
      active = false;
    };
  }, [url]);

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `${slug}-qr.svg`;
    a.click();
    URL.revokeObjectURL(blobUrl);
  };

  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border p-5 text-center ${compact ? "max-w-[260px]" : "mx-auto max-w-xs"}`}
      style={{
        borderColor,
        backgroundColor: surfaceColor,
        color: textColor,
      }}
    >
      {pngUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pngUrl}
          alt={`QR code for ${url}`}
          width={compact ? 160 : 192}
          height={compact ? 160 : 192}
          className="rounded-xl bg-white p-2"
        />
      ) : (
        <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-white/80 text-xs text-gray-500">
          Generating QR...
        </div>
      )}

      <p className="text-xs break-all" style={{ color: mutedColor }}>
        {url}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {pngUrl && (
          <a
            href={pngUrl}
            download={`${slug}-qr.png`}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85"
            style={{ borderColor, color: primaryColor }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PNG</span>
          </a>
        )}
        {svgMarkup && (
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85"
            style={{ borderColor, color: primaryColor }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SVG</span>
          </button>
        )}
      </div>
    </div>
  );
}
