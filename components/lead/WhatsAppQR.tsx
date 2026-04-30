"use client";

import { QRCodeSVG } from "qrcode.react";

function waPrefillHref(companyName: string): string | null {
  const raw = process.env.NEXT_PUBLIC_CONVERGEO_WHATSAPP || "";
  const dial = raw.replace(/\D/g, "");
  if (!dial) return null;
  const msg = encodeURIComponent(
    `Hi Prosper — I'm with ${companyName} and want to learn more about Convergeo.`
  );
  return `https://wa.me/${dial}?text=${msg}`;
}

export function WhatsAppQR({ companyName }: { companyName: string }) {
  const value = waPrefillHref(companyName);
  if (!value) return null;

  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-4 mt-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-convergeo-orange">
        Prefer WhatsApp?
      </p>
      <p className="mt-2 text-xs text-muted leading-relaxed">
        Scan from your phone — opens WhatsApp pre-filled so you never have to retype numbers on the spot.
      </p>
      <div className="mt-4 flex justify-center sm:justify-start">
        <div className="rounded-lg bg-white/80 p-2 dark:bg-black/60">
          <QRCodeSVG
            value={value}
            size={120}
            level="M"
            marginSize={0}
            fgColor="#cd5c34"
            bgColor="transparent"
          />
        </div>
      </div>
      <p className="mt-3 text-[11px] text-subtle italic">Powered by WhatsApp scan-to-chat</p>
    </div>
  );
}
