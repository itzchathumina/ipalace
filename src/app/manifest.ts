import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "iPalace — Brand New Sealed iPhones & Genuine Accessories",
    short_name: "iPalace",
    description:
      "Sri Lanka's trusted flagship store for 100% factory-sealed Brand New iPhones & genuine Apple accessories.",
    start_url: "/",
    display: "standalone",
    background_color: "#090a10",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon",
        sizes: "64x64",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
