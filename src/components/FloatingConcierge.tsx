"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  MessageCircle,
  Sparkles,
  X,
  Send,
  ShoppingBag,
  Trash2,
  Mic,
  Zap,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { formatLKR } from "@/lib/format";
import { useApp } from "./Providers";

interface SuggestedProduct {
  id: number;
  slug: string;
  name: string;
  category_name: string;
  image: string;
  min_price: number;
  total_stock: number;
  trcsl_approved: boolean;
  default_variant?: {
    variantId: number;
    title: string;
    sku: string;
    stock: number;
  };
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  products?: SuggestedProduct[];
  meta?: {
    mode: string;
    model: string;
    tokensUsed: number;
  };
}

const STARTER_PROMPTS = [
  "iPhone under Rs. 300,000?",
  "Best Pro camera iPhone?",
  "300k aduwen honda phone ekak",
  "COD & delivery fees?",
  "MagSafe charger & power bank?",
];

function renderSimpleRichText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, lIdx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith("* ") || trimmed.startsWith("- ");
    const cleanLine = isBullet ? trimmed.slice(2) : line;
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, pIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={pIdx} className="font-bold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={pIdx}>{part}</React.Fragment>;
    });

    if (isBullet) {
      return (
        <span key={lIdx} className="flex items-start gap-1.5">
          <span className="text-indigo-500 font-bold leading-relaxed">•</span>
          <span className="flex-1">{rendered}</span>
        </span>
      );
    }

    return (
      <span key={lIdx} className="block min-h-[0.9em]">
        {rendered}
      </span>
    );
  });
}

export function FloatingConcierge({
  whatsapp,
  aiEnabled = true,
}: {
  whatsapp: string;
  aiEnabled?: boolean;
}) {
  const { addToCart, showToast } = useApp();
  const [showTop, setShowTop] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const seqRef = useRef(0);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Ayubowan! Ask me anything about **Brand New Sealed iPhones**, accessories, LKR prices, Store Pickup, or COD — in **English, සිංහල, or Singlish**.",
      meta: { mode: "zero_token_faq", model: "iPalace AI", tokensUsed: 0 },
    },
  ]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (chatOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, chatOpen]);

  const waHref = `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    "Hi iPalace! I need help choosing a Brand New iPhone or accessory."
  )}`;

  const sendMessage = async (textOverride?: string) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || loading) return;

    const nextSeq = () => {
      seqRef.current += 1;
      return seqRef.current;
    };

    const userMsg: ChatMessage = {
      id: `u-${nextSeq()}`,
      role: "user",
      text: msg,
    };

    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const historyPayload = nextMsgs
        .filter((m) => m.id !== "welcome")
        .slice(-5, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, history: historyPayload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${nextSeq()}`,
            role: "assistant",
            text: data.error || "Temporary hiccup — please try again in a moment.",
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${nextSeq()}`,
          role: "assistant",
          text: data.reply,
          products: Array.isArray(data.products) ? data.products : [],
          meta: {
            mode: data.mode,
            model: data.model,
            tokensUsed: Number(data.tokensUsed ?? 0),
          },
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${nextSeq()}`,
          role: "assistant",
          text: "Could not reach iPalace AI right now. You can chat directly via WhatsApp below!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SR) {
      showToast("Voice input is not supported in this browser.", "info");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript ?? "";
      if (spoken) setInput(spoken);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const resetChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        text: "Chat cleared! Ask me about any sealed iPhone, charger, MagSafe bank, or COD delivery.",
        meta: { mode: "zero_token_faq", model: "iPalace AI", tokensUsed: 0 },
      },
    ]);
  };

  return (
    <>
      {/* Floating Action Stack */}
      <div className="fixed bottom-16 md:bottom-5 left-3 sm:left-5 z-40 flex flex-col items-start gap-2 no-print">
        <AnimatePresence>
          {showTop && !chatOpen && (
            <motion.button
              initial={{ opacity: 0, scale: 0.7, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.7, y: 10 }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Scroll to top"
              className="w-10 h-10 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-zinc-200 dark:border-white/15 text-zinc-800 dark:text-zinc-100 shadow-lg flex items-center justify-center hover:bg-zinc-950 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2">
          {aiEnabled && (
            <motion.button
              type="button"
              onClick={() => setChatOpen((o) => !o)}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.95 }}
              aria-label="Open iPalace AI Concierge"
              className="relative inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white px-3.5 sm:px-4 py-3 shadow-xl shadow-indigo-600/30 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold tracking-tight">iPalace AI</span>
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            </motion.button>
          )}

          <motion.a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            aria-label="WhatsApp Concierge"
            className="group relative inline-flex items-center gap-2 rounded-2xl bg-emerald-600 text-white px-3 sm:px-3.5 py-3 shadow-xl shadow-emerald-600/30 hover:bg-emerald-500 transition-colors"
          >
            <MessageCircle className="w-4 h-4 relative z-10" />
            <span className="text-xs font-bold relative z-10 hidden sm:inline">
              WhatsApp
            </span>
          </motion.a>
        </div>
      </div>

      {/* Ultra-Modern Responsive AI Chat Drawer */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="fixed bottom-16 md:bottom-20 left-3 right-3 sm:right-auto sm:left-5 sm:w-[410px] max-h-[78vh] z-50 rounded-3xl bg-white dark:bg-[#0e101a] border border-zinc-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden no-print"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-zinc-950 via-indigo-950 to-zinc-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center shrink-0 shadow-md">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black tracking-tight flex items-center gap-1.5">
                    iPalace AI Concierge
                  </div>
                  <div className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1 truncate">
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                    Live Stock · English / සිංහල / Singlish
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={resetChat}
                  title="Clear chat"
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close AI chat"
                  className="p-1.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-zinc-50/70 dark:bg-[#090b12]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      m.role === "user"
                        ? "bg-zinc-950 dark:bg-indigo-600 text-white rounded-br-sm"
                        : "bg-white dark:bg-[#141724] border border-zinc-200/80 dark:border-white/10 text-zinc-800 dark:text-zinc-100 rounded-bl-sm"
                    }`}
                  >
                    <div className="space-y-1">{renderSimpleRichText(m.text)}</div>

                    {m.role === "assistant" && m.meta && m.id !== "welcome" && (
                      <div className="mt-2 pt-1.5 border-t border-zinc-100 dark:border-white/10 flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Zap className="w-2.5 h-2.5 text-indigo-500" />
                          {m.meta.mode === "zero_token_faq"
                            ? "Instant Answer"
                            : "iPalace AI · Verified Live Stock"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Clickable Live Product Cards */}
                  {m.products && m.products.length > 0 && (
                    <div className="mt-2 w-full max-w-[92%] space-y-2">
                      {m.products.map((prod) => (
                        <div
                          key={prod.id}
                          className="rounded-2xl bg-white dark:bg-[#141724] border border-zinc-200 dark:border-white/10 p-2.5 flex items-center gap-2.5 shadow-xs"
                        >
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="w-12 h-12 rounded-xl object-cover bg-zinc-100 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <Link
                              href={`/product/${prod.slug}`}
                              onClick={() => setChatOpen(false)}
                              className="text-xs font-extrabold text-zinc-950 dark:text-white hover:text-indigo-600 truncate block"
                            >
                              {prod.name}
                            </Link>
                            <div className="flex items-center gap-2 text-[11px] mt-0.5">
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                {formatLKR(prod.min_price)}
                              </span>
                              <span className="text-emerald-600 font-semibold">
                                {prod.total_stock > 0 ? `${prod.total_stock} left` : "Out"}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {prod.default_variant && prod.default_variant.stock > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  addToCart(
                                    {
                                      productId: prod.id,
                                      variantId: prod.default_variant!.variantId,
                                      slug: prod.slug,
                                      name: prod.name,
                                      variantTitle: prod.default_variant!.title,
                                      sku: prod.default_variant!.sku,
                                      price: prod.min_price,
                                      image: prod.image,
                                      quantity: 1,
                                      maxStock: prod.default_variant!.stock,
                                    },
                                    false
                                  );
                                }}
                                className="rounded-xl bg-zinc-950 dark:bg-indigo-600 text-white p-2 hover:bg-indigo-600 cursor-pointer"
                                title="Quick Add to Bag"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <Link
                              href={`/product/${prod.slug}`}
                              onClick={() => setChatOpen(false)}
                              className="rounded-xl border border-zinc-200 dark:border-white/15 p-2 text-zinc-600 dark:text-zinc-300 hover:text-indigo-600"
                              title="View Product"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-sm bg-white dark:bg-[#141724] border border-zinc-200 dark:border-white/10 px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.3s]" />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* 1-Tap Quick Prompts */}
            <div className="px-3 py-2 border-t border-zinc-100 dark:border-white/10 bg-white dark:bg-[#0e101a] flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {STARTER_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  disabled={loading}
                  className="rounded-full bg-zinc-100 dark:bg-white/10 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 text-zinc-700 dark:text-zinc-200 text-[11px] font-semibold px-3 py-1 whitespace-nowrap cursor-pointer transition"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0e101a] flex items-center gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={handleVoiceInput}
                title="Voice input"
                className={`p-2 rounded-xl transition cursor-pointer ${
                  listening
                    ? "bg-rose-500 text-white animate-pulse"
                    : "bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200"
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask price, specs, COD..."
                maxLength={500}
                className="flex-1 min-w-0 rounded-xl bg-zinc-100 dark:bg-white/10 border border-transparent focus:border-indigo-500 px-3.5 py-2 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white p-2.5 cursor-pointer transition shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
