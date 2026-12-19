import { getRawDb } from "./db";
import { normalizeSriLankaPhone } from "./security";

function logNotification(
  channel: "email" | "sms" | "whatsapp",
  recipient: string,
  subject: string,
  body: string,
  status: string
) {
  try {
    const db = getRawDb();
    db.prepare(
      `INSERT INTO notifications_log (channel, recipient, subject, body, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(channel, recipient, subject, body, status, new Date().toISOString());
  } catch (err) {
    console.error("Notification log error:", err);
  }
}

export async function sendEmailNotification(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "iPalace <orders@ipalace.lk>";

  if (!apiKey) {
    logNotification("email", params.to, params.subject, params.text, "logged_local");
    return { ok: true, mode: "local_log" as const };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html ?? `<p>${params.text.replace(/\n/g, "<br/>")}</p>`,
      }),
    });

    const status = res.ok ? "sent" : `failed_${res.status}`;
    logNotification("email", params.to, params.subject, params.text, status);
    return { ok: res.ok, mode: "resend" as const };
  } catch {
    logNotification("email", params.to, params.subject, params.text, "error");
    return { ok: false, mode: "resend" as const };
  }
}

export async function sendSmsNotification(params: {
  phone: string;
  message: string;
}) {
  const normalized = normalizeSriLankaPhone(params.phone);
  const userId = process.env.NOTIFYLK_USER_ID;
  const apiKey = process.env.NOTIFYLK_API_KEY;
  const senderId = process.env.NOTIFYLK_SENDER_ID || "iPalace";

  if (!userId || !apiKey || !normalized) {
    logNotification("sms", params.phone, "SMS Alert", params.message, "logged_local");
    return { ok: true, mode: "local_log" as const };
  }

  try {
    const url = new URL("https://app.notify.lk/api/v1/send");
    url.searchParams.set("user_id", userId);
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("sender_id", senderId);
    url.searchParams.set("to", normalized);
    url.searchParams.set("message", params.message);

    const res = await fetch(url.toString(), { method: "POST" });
    logNotification(
      "sms",
      normalized,
      "SMS Alert",
      params.message,
      res.ok ? "sent" : `failed_${res.status}`
    );
    return { ok: res.ok, mode: "notifylk" as const };
  } catch {
    logNotification("sms", normalized, "SMS Alert", params.message, "error");
    return { ok: false, mode: "notifylk" as const };
  }
}

export async function sendWhatsAppNotification(params: {
  phone: string;
  message: string;
}) {
  const normalized = normalizeSriLankaPhone(params.phone);
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;

  if (!token || !phoneId || !normalized) {
    logNotification(
      "whatsapp",
      params.phone,
      "WhatsApp Alert",
      params.message,
      "logged_local"
    );
    return { ok: true, mode: "local_log" as const };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${phoneId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalized,
          type: "text",
          text: { body: params.message },
        }),
      }
    );
    logNotification(
      "whatsapp",
      normalized,
      "WhatsApp Alert",
      params.message,
      res.ok ? "sent" : `failed_${res.status}`
    );
    return { ok: res.ok, mode: "whatsapp_cloud" as const };
  } catch {
    logNotification("whatsapp", normalized, "WhatsApp Alert", params.message, "error");
    return { ok: false, mode: "whatsapp_cloud" as const };
  }
}

export async function dispatchOrderPlacedAlerts(order: {
  order_number: string;
  access_token?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  total_amount: number;
  payment_method: string;
  store_email?: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const trackLink = order.access_token
    ? `${siteUrl}/orders/${order.order_number}?token=${order.access_token}`
    : `${siteUrl}/orders/${order.order_number}`;
  const formattedTotal = `Rs. ${order.total_amount.toLocaleString("en-LK")}`;

  const msg = `Hi ${order.customer_name}, your iPalace order ${order.order_number} (${formattedTotal}) is received! Track: ${trackLink}`;

  await Promise.all([
    sendEmailNotification({
      to: order.customer_email,
      subject: `iPalace Order Confirmed — ${order.order_number}`,
      text: `${msg}\n\nPayment Method: ${order.payment_method.replace("_", " ").toUpperCase()}\nThank you for choosing iPalace — 100% Brand New Sealed Apple & Gear.`,
    }),
    sendSmsNotification({ phone: order.customer_phone, message: msg }),
    sendWhatsAppNotification({ phone: order.customer_phone, message: msg }),
    order.store_email
      ? sendEmailNotification({
          to: order.store_email,
          subject: `[New Order] ${order.order_number} — ${formattedTotal}`,
          text: `New order from ${order.customer_name} (${order.customer_phone}) — ${formattedTotal} via ${order.payment_method}.`,
        })
      : Promise.resolve(),
  ]);
}

export async function dispatchOrderStatusAlert(order: {
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  order_status: string;
  payment_status: string;
  courier_name?: string;
  tracking_number?: string;
}) {
  const trackingPart = order.tracking_number
    ? ` Courier: ${order.courier_name || "Express"} · Tracking #: ${order.tracking_number}.`
    : "";
  const msg = `iPalace Update: Order ${order.order_number} is now ${order.order_status.replace("_", " ").toUpperCase()} (Payment: ${order.payment_status.replace("_", " ")}).${trackingPart}`;

  await Promise.all([
    sendEmailNotification({
      to: order.customer_email,
      subject: `Order ${order.order_number} Update — ${order.order_status.toUpperCase()}`,
      text: `Hi ${order.customer_name},\n\n${msg}\n\nThank you,\niPalace Sri Lanka`,
    }),
    sendSmsNotification({ phone: order.customer_phone, message: msg }),
  ]);
}
