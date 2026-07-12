import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-be-vietnam-pro",
});

export const metadata: Metadata = {
  title: "HTGo Money - Quản lý tài chính cá nhân",
  description: "Ứng dụng quản lý tài chính cá nhân hiện đại, thông minh và thân thiện.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "HTGo Money",
  },
};

export const viewport: Viewport = {
  themeColor: "#4CAF7D",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} font-sans h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-main-text">
        {children}
      </body>
    </html>
  );
}
