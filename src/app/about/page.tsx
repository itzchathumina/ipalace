import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Store, Truck, Landmark, Award, ArrowRight } from "lucide-react";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About iPalace | Sri Lanka's Brand New Apple & Gear Flagship",
  description:
    "Discover why iPalace lists only 100% factory-sealed Brand New iPhones online alongside genuine Apple, Anker, UGREEN, Spigen & JBL accessories.",
};

export default function AboutPage() {
  const s = getSettings();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="rounded-3xl bg-zinc-950 text-white p-8 sm:p-12 space-y-5 relative overflow-hidden">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold px-3 py-1">
          <ShieldCheck className="w-3.5 h-3.5" /> 100% Brand New Sealed Standard
        </span>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight max-w-2xl">
          Zero Guesswork. Only Factory-Sealed Apple &amp; Genuine Gear.
        </h1>
        <p className="text-zinc-300 text-sm sm:text-base max-w-2xl leading-relaxed">
          {s.store_name || "iPalace"} was built around one simple promise for Sri Lankan Apple buyers:
          never list unpredictable used stock online. Every iPhone you order on iPalace.lk arrives
          unactivated with intact Apple pull tabs, backed by IMEI-tracked 1-year warranty and real human
          support at our Colombo 03 showroom.
        </p>
        <div className="pt-2">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-2xl bg-white text-zinc-950 px-5 py-3 text-xs font-bold hover:bg-indigo-50"
          >
            Explore Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: ShieldCheck, title: "TRCSL & Serial Verified", desc: "Verify unactivated status live on Apple's official server before you pay." },
          { icon: Store, title: "Flagship Showroom", desc: s.store_address || "No. 248, Galle Road, Kollupitiya, Colombo 03" },
          { icon: Truck, title: "Islandwide Express", desc: "Same-day Colombo delivery & 1–3 day tracked courier nationwide." },
          { icon: Landmark, title: "Flexible Payments", desc: "Store Pickup, Cash on Delivery, or Direct Bank Transfer with instant slip review." },
        ].map((item) => (
          <div key={item.title} className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <item.icon className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-zinc-950 text-sm">{item.title}</h3>
            <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Award className="w-6 h-6 text-indigo-600 shrink-0 mt-1" />
          <div>
            <h2 className="font-extrabold text-zinc-950">Need Help Picking Your Next iPhone?</h2>
            <p className="text-sm text-zinc-600">
              Visit us in Kollupitiya ({s.store_hours || "Mon - Sat: 10 AM - 8 PM"}) or reach out directly.
            </p>
          </div>
        </div>
        <Link
          href="/contact"
          className="rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white px-5 py-2.5 text-xs font-bold shrink-0"
        >
          Contact Showroom
        </Link>
      </div>
    </div>
  );
}
