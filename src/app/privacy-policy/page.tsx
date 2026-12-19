import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | iPalace Sri Lanka",
  description:
    "How iPalace collects, stores, and protects customer details, delivery addresses, and bank transfer slips under Sri Lanka PDPA guidelines.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1">
          <ShieldCheck className="w-3.5 h-3.5" /> Sri Lanka PDPA Compliant Policy
        </span>
        <h1 className="text-3xl font-black text-zinc-950">Privacy Policy</h1>
        <p className="text-sm text-zinc-500">Last updated: December 2026</p>
      </div>

      <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 space-y-6 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">1. Information We Collect</h2>
          <p>
            When you place an order, create an account, or submit a Trade-In or Contact inquiry at iPalace,
            we collect your name, email address, Sri Lankan mobile/WhatsApp number, delivery address, and
            (only when choosing Direct Bank Transfer) your payment slip reference/image.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">2. Protection of Bank Transfer Slips</h2>
          <p>
            Uploaded bank transfer slips are stored privately on our server and are strictly access-gated.
            Only authorized iPalace billing staff and the verified order owner can access a bank slip. Slips
            are never indexed publicly or shared with third-party advertisers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">3. How We Use Your Data</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>To confirm, pack, and dispatch your Store Pickup, COD, or Bank Transfer orders.</li>
            <li>To register IMEI / Serial numbers for your 1-Year Official Warranty Pass.</li>
            <li>To send order status updates via Email, SMS, or WhatsApp.</li>
            <li>To send VIP drop or restock alerts only when you explicitly opt in.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">4. Cookies &amp; Local Storage</h2>
          <p>
            We use essential HTTP-only session cookies for secure sign-in and browser storage to preserve
            your shopping bag, dark/light theme, language preference, and comparison list.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">5. Your Rights &amp; Contact</h2>
          <p>
            You may request a copy of your stored order/account data or account deletion anytime via our{" "}
            <Link href="/contact" className="text-indigo-600 font-semibold underline">
              Contact Page
            </Link>{" "}
            or by emailing <span className="font-semibold">hello@ipalace.lk</span>.
          </p>
        </section>
      </div>
    </div>
  );
}
