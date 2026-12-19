import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Warranty & TRCSL Policy | iPalace Sri Lanka",
  description:
    "1-Year Official Apple International Warranty, TRCSL approval details, and factory-seal verification guarantee at iPalace.",
};

export default function WarrantyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1">
          <ShieldCheck className="w-3.5 h-3.5" /> Official Coverage
        </span>
        <h1 className="text-3xl font-black text-zinc-950">Warranty &amp; TRCSL Policy</h1>
        <p className="text-sm text-zinc-500">
          Every Brand New iPhone &amp; genuine accessory is backed by transparent IMEI-tracked warranty coverage.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-2">
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          <h2 className="font-extrabold text-zinc-950">1-Year Apple Care Warranty</h2>
          <p className="text-sm text-zinc-600">
            Starts only on the exact day you power on and activate your sealed iPhone. Verified live at{" "}
            <span className="font-mono text-xs">checkcoverage.apple.com</span>.
          </p>
        </div>
        <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-2">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          <h2 className="font-extrabold text-zinc-950">TRCSL Approved Units</h2>
          <p className="text-sm text-zinc-600">
            All iPhone models marked TRCSL Approved are registered for seamless Sri Lankan 4G/5G network
            operation across Dialog, Mobitel, Hutch, and Airtel.
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 space-y-5 text-sm text-zinc-700 leading-relaxed">
        <h2 className="text-lg font-extrabold text-zinc-950">How to Claim Warranty</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Keep your digital Order Invoice or Digital Warranty Pass (includes your recorded IMEI / Serial Number).</li>
          <li>Visit our Kollupitiya showroom or message our WhatsApp Concierge with your Order Number.</li>
          <li>Genuine accessories (Anker, UGREEN, Apple Chargers, Power Banks, Speakers) carry 6–18 months replacement warranty against manufacturing defects.</li>
        </ol>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-amber-900">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>Not Covered Under Warranty:</strong> Physical drops, cracked screens, liquid damage,
            unauthorized third-party repair tampering, or worn-out consumable cables. See our{" "}
            <Link href="/refund-policy" className="underline font-bold">
              Return &amp; Refund Policy
            </Link>{" "}
            for unopened-box return rules.
          </div>
        </div>
      </div>
    </div>
  );
}
