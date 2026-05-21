"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Clipboard, QrCode } from "lucide-react";

type Props = {
  url: string;
  label?: string;
  compact?: boolean;
};

export function ShareTools({ compact = false, label = "Share", url }: Props) {
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      errorCorrectionLevel: "M",
      margin: 1,
      scale: compact ? 4 : 6,
      color: {
        dark: "#141414",
        light: "#fbf7ef",
      },
    })
      .then((dataUrl) => {
        if (active) {
          setQrUrl(dataUrl);
        }
      })
      .catch(() => {
        if (active) {
          setQrUrl("");
        }
      });

    return () => {
      active = false;
    };
  }, [compact, url]);

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={`min-w-0 overflow-hidden rounded-md border border-line bg-white/72 ${compact ? "p-3" : "p-4"} shadow-[0_18px_50px_rgba(20,20,20,0.08)]`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            <QrCode size={14} />
            {label}
          </p>
          <p className="mt-1 truncate font-mono text-xs text-muted">{url}</p>
        </div>
        <button
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-sm bg-[#141414] px-3 text-xs font-medium text-[#f5f2ec]"
          onClick={copyUrl}
          type="button"
        >
          {copied ? <Check size={14} /> : <Clipboard size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {qrUrl && (
        <div className={`mt-3 grid place-items-center rounded-sm bg-[#fbf7ef] ${compact ? "p-2" : "p-3"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={`QR code for ${url}`} className={compact ? "size-24" : "size-36"} src={qrUrl} />
        </div>
      )}
    </div>
  );
}
