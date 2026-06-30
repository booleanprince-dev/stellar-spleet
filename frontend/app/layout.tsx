import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spleet — Non-Custodial Split Payments on Stellar",
  description: "Atomic, programmable payment splits. No middleman. Powered by Soroban.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ backgroundColor: "#0f0f1a" }}>
      <body className="min-h-screen flex flex-col" style={{ backgroundColor: "#0f0f1a" }}>
        <header className="border-b border-white/5 px-6 py-4">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#00c896] flex items-center justify-center">
                <span className="text-black font-bold text-xs">S</span>
              </div>
              <span className="font-bold text-white text-lg tracking-tight">Spleet</span>
            </a>
            <span className="text-xs px-2 py-1 rounded-full bg-[#4a9eff22] text-[#4a9eff] border border-[#4a9eff33]">
              Testnet
            </span>
          </div>
        </header>

        <main className="flex-1 px-6 py-8">
          <div className="max-w-2xl mx-auto">{children}</div>
        </main>

        <footer className="border-t border-white/5 px-6 py-4 text-center">
          <p className="text-xs text-[#555577]">
            Built on{" "}
            <span className="text-[#8888aa]">Stellar / Soroban</span>
            {" · "}
            Non-custodial · Atomic · Open source
          </p>
        </footer>
      </body>
    </html>
  );
}
