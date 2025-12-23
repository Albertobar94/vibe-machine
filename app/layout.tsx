import "./globals.css";

import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";

import { AppProvider } from "@/lib/store";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Vibe Machine - DJ Library Cleaner",
  description: "Clean your music library with style",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" style={{ overflow: "hidden", height: "100%", width: "100%" }}>
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased`}
        style={{ overflow: "hidden", height: "100%", width: "100%", margin: 0, padding: 0 }}
      >
        <AppProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              unstyled: true,
              classNames: {
                toast:
                  "bg-black/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 p-4 flex items-start gap-3 min-w-[320px]",
                title: "text-sm font-semibold text-white",
                description: "text-xs text-white/60 mt-0.5",
                actionButton:
                  "px-3 py-1.5 text-xs font-medium rounded-lg bg-[hsl(var(--primary))] text-black hover:opacity-90 transition-opacity",
                cancelButton:
                  "px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-white/60 hover:bg-white/5 transition-colors",
                closeButton: "text-white/40 hover:text-white/80 transition-colors",
                error: "border-red-500/30",
                success: "border-green-500/30",
                warning: "border-yellow-500/30",
                info: "border-blue-500/30",
                icon: "mt-0.5",
              },
            }}
            theme="dark"
            closeButton
          />
        </AppProvider>
      </body>
    </html>
  );
}
