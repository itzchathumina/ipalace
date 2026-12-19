"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Smartphone,
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { useApp } from "@/components/Providers";
import { SL_DISTRICTS } from "@/lib/format";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, showToast } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("Colombo");
  const [loading, setLoading] = useState(false);

  const passScore =
    (password.length >= 6 ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9]/.test(password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(password) ? 1 : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              phone,
              password,
              default_address: address,
              default_city: city,
              default_district: district,
            };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Authentication failed.", "error");
        return;
      }

      await refreshUser();
      showToast(
        mode === "login" ? `Welcome back, ${data.user.name}!` : "Account created!",
        "success"
      );
      router.push(data.user.role === "admin" ? "/admin" : "/account");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: demoPass }),
      });
      const data = await res.json();
      if (res.ok) {
        await refreshUser();
        showToast(`Signed in as ${data.user.name}`, "success");
        router.push(data.user.role === "admin" ? "/admin" : "/account");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white border border-zinc-200 p-7 sm:p-8 shadow-sm space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-zinc-950 text-white flex items-center justify-center mx-auto mb-3">
            <Smartphone className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-zinc-950">
            {mode === "login" ? "Sign in to iPalace" : "Create Customer Account"}
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Manage your orders, wishlist, saved addresses &amp; bank slips.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 rounded-2xl bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              mode === "login" ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              mode === "register" ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-zinc-200 pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number (+94 77 ...)"
                  className="w-full rounded-xl border border-zinc-200 pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-xl border border-zinc-200 pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full rounded-xl border border-zinc-200 pl-10 pr-10 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {mode === "login" && (
              <div className="text-right">
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
            )}

            {/* #70 Animated Password Strength Meter */}
            {mode === "register" && password.length > 0 && (
              <div className="grid grid-cols-4 gap-1 pt-0.5">
                {[1, 2, 3, 4].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-1 rounded-full transition-colors ${
                      passScore >= lvl
                        ? passScore >= 3
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                        : "bg-zinc-200"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {mode === "register" && (
            <div className="space-y-2 pt-1">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Default delivery address (optional)"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-zinc-200 px-3.5 py-2 text-sm"
                />
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                >
                  {SL_DISTRICTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white font-bold py-3 hover:bg-indigo-600 dark:hover:bg-indigo-500 transition cursor-pointer"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="pt-5 border-t border-zinc-200 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 text-center">
            Instant Demo Accounts
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickLogin("kasun@example.lk", "Customer@123")}
              className="rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 p-2.5 text-left transition cursor-pointer"
            >
              <div className="text-xs font-bold text-zinc-900">Customer Demo</div>
              <div className="text-[10px] text-zinc-500 truncate">kasun@example.lk</div>
            </button>
            <button
              type="button"
              onClick={() => quickLogin("admin@ipalace.lk", "Admin@123")}
              className="rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 p-2.5 text-left transition cursor-pointer"
            >
              <div className="text-xs font-bold text-indigo-700">Admin Demo</div>
              <div className="text-[10px] text-indigo-500 truncate">admin@ipalace.lk</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
