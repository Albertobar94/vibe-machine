import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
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
    <html lang="en" className="dark" style={{ overflow: 'hidden', height: '100%', width: '100%' }}>
      <body 
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased`}
        style={{ overflow: 'hidden', height: '100%', width: '100%', margin: 0, padding: 0 }}
      >
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
