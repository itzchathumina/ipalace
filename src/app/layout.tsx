import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { ScrollProgressBar } from "@/components/MotionPrimitives";
import { StorefrontChrome } from "@/components/StorefrontChrome";
import { getPublicSettings } from "@/lib/queries";
import { resolveSeasonConfig } from "@/lib/seasons";

export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ipalace.lk";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "iPalace | Brand New Sealed iPhones & Genuine Accessories",
    template: "%s | iPalace Sri Lanka",
  },
  description:
    "Shop 100% factory-sealed Brand New iPhones, MagSafe power banks, GaN chargers, smart watches, speakers, tempered glass & cases in Sri Lanka. Store Pickup, COD & Bank Transfer.",
  openGraph: {
    type: "website",
    locale: "en_LK",
    siteName: "iPalace Sri Lanka",
    title: "iPalace | Brand New Sealed iPhones & Genuine Accessories",
    description:
      "100% Factory-Sealed Brand New iPhones & Genuine Accessories in Colombo, Sri Lanka.",
    images: [{ url: "/images/hero-iphone.jpg", width: 1200, height: 630, alt: "iPalace Sri Lanka" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "iPalace | Brand New Sealed iPhones & Genuine Accessories",
    description:
      "100% Factory-Sealed Brand New iPhones & Genuine Accessories in Sri Lanka.",
    images: ["/images/hero-iphone.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = getPublicSettings();
  const ga4Id = (settings.ga4_id ?? "").trim();
  const metaPixelId = (settings.meta_pixel_id ?? "").trim();
  const tiktokPixelId = (settings.tiktok_pixel_id ?? "").trim();

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "MobilePhoneStore",
    name: settings.store_name || "iPalace",
    url: siteUrl,
    telephone: settings.store_phone || "+94 77 450 8800",
    email: settings.store_email || "hello@ipalace.lk",
    priceRange: "LKR",
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.store_address || "No. 248, Galle Road, Kollupitiya, Colombo 03",
      addressLocality: "Colombo",
      addressCountry: "LK",
    },
  };

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f8fafc] text-zinc-950">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />

        {ga4Id && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id.replace(/[^A-Za-z0-9_-]/g, "")}');`}
            </Script>
          </>
        )}

        {metaPixelId && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixelId.replace(/[^0-9]/g, "")}');fbq('track','PageView');`}
          </Script>
        )}

        {tiktokPixelId && (
          <Script id="tiktok-pixel" strategy="afterInteractive">
            {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var r=d.createElement("script");r.type="text/javascript";r.async=!0;r.src="https://analytics.tiktok.com/i18n/pixel/events.js?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(r,a)};ttq.load('${tiktokPixelId.replace(/[^A-Za-z0-9_-]/g, "")}');ttq.page();}(window,document,'ttq');`}
          </Script>
        )}

        <Providers initialSeason={resolveSeasonConfig(settings)}>
          <ScrollProgressBar />
          <StorefrontChrome settings={settings}>{children}</StorefrontChrome>
        </Providers>
      </body>
    </html>
  );
}
