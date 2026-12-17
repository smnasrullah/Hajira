export default function manifest() {
  return {
    name: "Hajira attendance register",
    short_name: "Hajira",
    description: "A simple attendance register for teachers.",
    start_url: "/attendance",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0e1938",
    theme_color: "#0e1938",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
