"use client";

import { Download } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";

export function QrCodeCard({ url, slug }: { url: string; slug: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `qrcode-${slug}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border p-4">
      <QRCodeCanvas ref={canvasRef} value={url} size={160} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleDownload}
      >
        <Download className="size-4" />
        Baixar QR code
      </Button>
    </div>
  );
}
