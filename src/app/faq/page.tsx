"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, HelpCircle, Search } from "lucide-react";

const FAQS = [
  {
    q: "Are all iPhones listed on iPalace.lk Brand New and Factory Sealed?",
    a: "Yes — 100%. We strictly never list used/pre-owned iPhones online because showroom used units sell out too quickly. Every iPhone ordered online arrives unactivated with intact green Apple pull tabs.",
  },
  {
    q: "Are your Brand New iPhones TRCSL Approved?",
    a: "Yes. Every iPhone model marked with the TRCSL Approved badge is cleared for Sri Lankan 4G/5G carriers (Dialog, Mobitel, Hutch, Airtel) and includes your IMEI/Serial recorded on your iPalace invoice & Digital Warranty Pass.",
  },
  {
    q: "What payment methods are currently accepted?",
    a: "You can pay via Store Pickup (inspect sealed box & pay at our Kollupitiya showroom), Cash on Delivery (COD), or Direct Bank Transfer (Commercial Bank / Sampath Bank) with instant slip upload.",
  },
  {
    q: "How much is delivery and how fast do orders arrive?",
    a: "Orders over Rs. 50,000 qualify for FREE islandwide delivery! Below Rs. 50,000: Colombo is Rs. 450 (same/next day), Gampaha & Kalutara Rs. 600 (1–2 days), and Outstation districts Rs. 950 (1–3 working days).",
  },
  {
    q: "Is there a Cash on Delivery limit for outstation districts?",
    a: "For courier cash-handling safety, outstation COD orders are capped at Rs. 150,000. Orders above Rs. 150,000 outside Colombo/Gampaha/Kalutara can be completed via Direct Bank Transfer or Store Pickup.",
  },
  {
    q: "How long does Bank Transfer verification take?",
    a: "Upload your transfer slip right at checkout or on your Order Details page. Our billing team typically verifies slips within 15–45 minutes during showroom hours and dispatches immediately.",
  },
  {
    q: "Can I cancel my order online?",
    a: "Yes! While your order status is Pending, you can cancel directly from your Order Details page and reserved stock is released immediately.",
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1">
          <HelpCircle className="w-3.5 h-3.5" /> Quick Answers
        </span>
        <h1 className="text-3xl font-black text-zinc-950">Frequently Asked Questions</h1>
        <p className="text-sm text-zinc-500">
          Everything you need to know about sealed iPhones, TRCSL, payments, and delivery.
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search warranty, COD, TRCSL, delivery..."
          className="w-full rounded-2xl bg-white border border-zinc-200 pl-11 pr-4 py-3 text-sm"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.q}
              className="rounded-2xl bg-white border border-zinc-200 overflow-hidden"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-bold text-sm text-zinc-950 cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 text-sm text-zinc-600 leading-relaxed border-t border-zinc-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-center pt-4 text-xs text-zinc-500">
        Still have a question?{" "}
        <Link href="/contact" className="text-indigo-600 font-bold underline">
          Contact our Kollupitiya team
        </Link>
      </div>
    </div>
  );
}
