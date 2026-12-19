import React from "react";
import type { Metadata } from "next";
import { RotateCcw } from "lucide-react";

export const metadata: Metadata = {
  title: "Return & Refund Policy | iPalace Sri Lanka",
  description:
    "Clear 7-day sealed-box return rules, Dead-on-Arrival (DOA) instant replacement, and bank transfer refund timelines.",
};

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1">
          <RotateCcw className="w-3.5 h-3.5" /> Fair Returns
        </span>
        <h1 className="text-3xl font-black text-zinc-950">Return &amp; Refund Policy</h1>
      </div>

      <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 space-y-6 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">1. Sealed Brand New iPhones</h2>
          <p>
            Because every iPhone is sold factory-sealed and unactivated, change-of-mind returns are accepted
            within <strong>7 days</strong> only if the <strong>green Apple factory pull-tab seals remain 100% intact and unopened</strong>.
            Once the seal is broken or the device is activated with Apple servers, change-of-mind returns cannot be accepted.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">2. Dead-on-Arrival (DOA) Manufacturing Defects</h2>
          <p>
            If a newly unboxed device or genuine accessory exhibits a verified factory hardware defect within{" "}
            <strong>48 hours of delivery/pickup</strong>, iPalace provides a priority replacement or official
            Apple warranty swap at zero extra cost.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">3. Accessories &amp; Tempered Glass</h2>
          <p>
            Unopened power banks, chargers, cables, smart watches, speakers, and back covers can be exchanged
            within 7 days. Applied tempered glass or lens protectors cannot be returned once peeled.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">4. Refund Processing</h2>
          <p>
            Approved refunds for Bank Transfer or Cash orders are transferred back to your Sri Lankan bank
            account within <strong>2–3 business days</strong> after showroom inspection.
          </p>
        </section>
      </div>
    </div>
  );
}
