import React from "react";
import Link from "next/link";
import { Smartphone, ArrowRight, PackageSearch } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full rounded-3xl bg-white border border-zinc-200 p-8 sm:p-10 text-center space-y-5 shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Smartphone className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-indigo-600">
            404 · Page Not Found
          </span>
          <h1 className="text-3xl font-extrabold text-zinc-950">
            Looks like this device isn&apos;t unboxed yet
          </h1>
          <p className="text-sm text-zinc-500">
            The page you&apos;re looking for may have moved. Jump straight back into our Brand New iPhones or track your order below.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/shop?category=brand-new-iphones"
            className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white text-xs font-bold px-5 py-3 hover:bg-indigo-600 transition"
          >
            Shop Brand New iPhones <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/track-order"
            className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 text-zinc-800 text-xs font-bold px-5 py-3 hover:bg-zinc-50 transition"
          >
            <PackageSearch className="w-4 h-4" /> Track Order
          </Link>
        </div>
      </div>
    </div>
  );
}
