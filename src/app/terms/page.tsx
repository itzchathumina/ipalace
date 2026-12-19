import React from "react";
import type { Metadata } from "next";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions | iPalace Sri Lanka",
  description:
    "Terms of purchase, Store Pickup reservations, Cash on Delivery limits, and Bank Transfer verification rules at iPalace.",
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1">
          <FileText className="w-3.5 h-3.5" /> Store Terms
        </span>
        <h1 className="text-3xl font-black text-zinc-950">Terms &amp; Conditions</h1>
        <p className="text-sm text-zinc-500">Effective: December 2026</p>
      </div>

      <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 space-y-6 text-sm text-zinc-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">1. 100% Brand New Sealed Online Catalog</h2>
          <p>
            All iPhones listed on iPalace.lk are strictly 100% factory-sealed, unactivated brand-new units.
            Pre-owned/used devices are never sold online due to fast showroom turnover.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">2. Payment Methods &amp; Reservation Window</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Store Pickup (Pay at Store):</strong> Reserved units are held for your selected showroom pickup date/slot. You may inspect the intact factory seal before paying.</li>
            <li><strong>Cash on Delivery (COD):</strong> Available across Colombo &amp; suburbs for all orders, and islandwide up to the configured outstation COD security cap.</li>
            <li><strong>Direct Bank Transfer:</strong> Pending bank transfer orders without an uploaded slip expire automatically after 48 hours and reserved stock is released back to inventory.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">3. Pricing &amp; Stock Availability</h2>
          <p>
            All prices are displayed in Sri Lankan Rupees (LKR). While inventory is tracked in real time,
            iPalace reserves the right to cancel and refund any order affected by verified pricing or supplier errors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-zinc-950">4. Order Cancellations</h2>
          <p>
            Customers can self-cancel any order directly from the Order Details page while its status is{" "}
            <strong>Pending</strong>. Once packed or dispatched, please contact our showroom immediately.
          </p>
        </section>
      </div>
    </div>
  );
}
