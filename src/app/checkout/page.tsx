import React from "react";
import { getSettings } from "@/lib/queries";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  const settings = getSettings();
  return <CheckoutClient settings={settings} />;
}
