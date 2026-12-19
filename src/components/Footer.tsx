"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Smartphone,
  MapPin,
  Phone,
  Clock,
  ShieldCheck,
  Store,
  Truck,
  Landmark,
  Bell,
  CheckCircle2,
} from "lucide-react";

export function Footer({ settings }: { settings?: Record<string, string> }) {
  const s = settings ?? {};
  const [subEmail, setSubEmail] = useState("");
  const [subStatus, setSubStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subEmail.trim()) return;
    setSubStatus("loading");
    try {
      const res = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: subEmail, source: "footer" }),
      });
      if (res.ok) {
        setSubStatus("done");
        setSubEmail("");
      } else {
        setSubStatus("error");
      }
    } catch {
      setSubStatus("error");
    }
  };

  return (
    <footer className="relative bg-[#06070c] text-zinc-300 border-t border-white/10 mt-16 no-print overflow-hidden">
      <div className="absolute inset-0 bg-dot-grid opacity-25 pointer-events-none" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 text-white mb-4">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight">
              {s.store_name || "iPalace"}
            </span>
          </div>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Sri Lanka&apos;s trusted flagship destination for factory-sealed Brand New iPhones &amp; genuine accessories. Online stock is strictly 100% Brand New sealed units.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1.5">
            <ShieldCheck className="w-4 h-4" /> TRCSL &amp; Official Warranty
          </div>

          {/* Compact VIP Drop / Restock Newsletter */}
          <form onSubmit={handleSubscribe} className="mt-5 space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-indigo-400" /> VIP iPhone Drops &amp; Deals
            </label>
            {subStatus === "done" ? (
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Subscribed to VIP alerts!
              </div>
            ) : (
              <div className="flex gap-1.5">
                <input
                  type="email"
                  required
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                  placeholder="Your email for drops..."
                  className="flex-1 min-w-0 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="submit"
                  disabled={subStatus === "loading"}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
                >
                  Join
                </button>
              </div>
            )}
          </form>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-4">Shop Categories</h4>
          <ul className="space-y-2.5 text-sm text-zinc-400">
            <li><Link href="/shop?category=brand-new-iphones" className="hover:text-white transition">Brand New iPhones</Link></li>
            <li><Link href="/shop?category=power-banks" className="hover:text-white transition">MagSafe &amp; PD Power Banks</Link></li>
            <li><Link href="/shop?category=chargers" className="hover:text-white transition">Apple &amp; GaN Chargers</Link></li>
            <li><Link href="/shop?category=smart-watches" className="hover:text-white transition">Smart Watches</Link></li>
            <li><Link href="/shop?category=speakers" className="hover:text-white transition">Bluetooth Speakers</Link></li>
            <li><Link href="/shop?category=tempered-glass" className="hover:text-white transition">Phone &amp; Camera Tempered</Link></li>
            <li><Link href="/shop?category=back-covers" className="hover:text-white transition">MagSafe Back Covers</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-4">Customer Care &amp; Policies</h4>
          <ul className="space-y-2.5 text-sm text-zinc-400">
            <li><Link href="/track-order" className="text-white hover:text-indigo-400 font-medium">Track Your Order</Link></li>
            <li><Link href="/warranty-policy" className="hover:text-white transition">Warranty &amp; TRCSL Policy</Link></li>
            <li><Link href="/refund-policy" className="hover:text-white transition">Return &amp; Refund Policy</Link></li>
            <li><Link href="/faq" className="hover:text-white transition">FAQs</Link></li>
            <li><Link href="/about" className="hover:text-white transition">About iPalace</Link></li>
            <li><Link href="/contact" className="hover:text-white transition">Contact Showroom</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-white transition text-xs">Privacy Policy</Link> · <Link href="/terms" className="hover:text-white transition text-xs">Terms</Link></li>
            <li><Link href="/admin" className="text-zinc-500 hover:text-zinc-300 text-xs">Staff / Admin Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-4">Visit &amp; Payment Options</h4>
          <ul className="space-y-3 text-sm text-zinc-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>{s.store_address || "No. 248, Galle Road, Kollupitiya, Colombo 03"}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>{s.store_phone || "+94 77 450 8800"}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>{s.store_hours || "Mon - Sat: 10:00 AM - 8:00 PM"}</span>
            </li>
            <li className="pt-2 border-t border-white/10 space-y-1.5 text-xs">
              <div className="flex items-center gap-2"><Store className="w-3.5 h-3.5 text-indigo-400" /> Store Pickup (Pay at Store)</div>
              <div className="flex items-center gap-2"><Truck className="w-3.5 h-3.5 text-indigo-400" /> Islandwide Cash on Delivery</div>
              <div className="flex items-center gap-2"><Landmark className="w-3.5 h-3.5 text-indigo-400" /> Direct Bank Transfer + Slip</div>
            </li>
          </ul>
        </div>
      </div>

      <div className="relative z-10 border-t border-white/10 py-5 px-4 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} {s.store_name || "iPalace"}. All rights reserved. Brand New Sealed Devices &amp; Genuine Accessories. · Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-zinc-300">⌘K</kbd> anytime to quick-search.
      </div>
    </footer>
  );
}
