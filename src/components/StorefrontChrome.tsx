"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { resolveSeasonConfig } from "@/lib/seasons";
import { Navbar } from "./Navbar";
import { CartDrawer } from "./CartDrawer";
import { FloatingConcierge } from "./FloatingConcierge";
import { Footer } from "./Footer";
import { CustomerShellExtras } from "./CustomerShellExtras";
import { CommandPalette } from "./CommandPalette";
import { SeasonalOverlay, SeasonalTopRibbon } from "./SeasonalOverlay";

export function StorefrontChrome({
  children,
  settings,
}: {
  children: React.ReactNode;
  settings: Record<string, string>;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  if (isAdminRoute) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  const season = resolveSeasonConfig(settings);

  return (
    <>
      <SeasonalTopRibbon config={season} />
      <Navbar
        announcement={settings.announcement_text}
        hideAnnouncement={season.isActive}
      />
      <CartDrawer />
      <main className="flex-1 pb-16 md:pb-0 relative z-10">{children}</main>
      <SeasonalOverlay settings={settings} />
      <FloatingConcierge
        whatsapp={settings.store_whatsapp || "94774508800"}
        aiEnabled={settings.ai_enabled !== "0"}
      />
      <CustomerShellExtras onOpenSearch={() => setMobileSearchOpen(true)} />
      <CommandPalette
        open={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
      />
      <Footer settings={settings} />
    </>
  );
}
