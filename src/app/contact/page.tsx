"use client";

import React, { useState } from "react";
import { MapPin, Phone, Clock, Mail, Send, CheckCircle2, MessageCircle } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("Product / Stock Inquiry");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send message.");
      } else {
        setSent(true);
        setName("");
        setEmail("");
        setPhone("");
        setMessage("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-zinc-950">Contact iPalace Showroom</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Fast support for Brand New iPhones, genuine accessories, warranty claims, and bulk corporate orders.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4 text-sm text-zinc-700">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-zinc-950">Colombo Flagship Showroom</div>
                <div>No. 248, Galle Road, Kollupitiya, Colombo 03, Sri Lanka</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-zinc-950">Hotline &amp; WhatsApp</div>
                <div>+94 77 450 8800</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-zinc-950">Email</div>
                <div>hello@ipalace.lk</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-zinc-950">Opening Hours</div>
                <div>Mon – Sat: 10:00 AM – 8:00 PM · Sun: 11:00 AM – 6:00 PM</div>
              </div>
            </div>
            <a
              href="https://wa.me/94774508800"
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-white py-3 text-xs font-bold hover:bg-emerald-700"
            >
              <MessageCircle className="w-4 h-4" /> Chat Instantly on WhatsApp
            </a>
          </div>

          <div className="rounded-3xl overflow-hidden border border-zinc-200 bg-white">
            <iframe
              title="iPalace Kollupitiya Showroom Map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=79.845%2C6.905%2C79.858%2C6.918&layer=mapnik&marker=6.9117%2C79.8505"
              className="w-full h-56 border-0"
              loading="lazy"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-zinc-950 mb-4">Send Us a Message</h2>
            {sent ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <div className="font-extrabold text-emerald-950">Message Received!</div>
                <p className="text-xs text-emerald-800">
                  Our Kollupitiya team has received your inquiry and will reply shortly.
                </p>
                <button
                  onClick={() => setSent(false)}
                  className="rounded-xl bg-emerald-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-zinc-600 block mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Kasun Perera"
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-600 block mb-1">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="077 123 4567"
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-zinc-600 block mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.lk"
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-600 block mb-1">Topic</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                    >
                      <option>Product / Stock Inquiry</option>
                      <option>Order Status / Delivery</option>
                      <option>Warranty / IMEI Verification</option>
                      <option>Trade-In Inquiry</option>
                      <option>Corporate / Bulk Order</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-600 block mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you today?"
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 dark:bg-indigo-600 text-white px-6 py-3 text-xs font-bold hover:bg-indigo-600 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" /> {submitting ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
