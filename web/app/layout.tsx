import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Footer from "@/components/Footer";

const SITE_URL = "https://buger.github.io/source-originality-score/";
const SIBLING_URL = "https://buger.github.io/source-bias-atlas/";
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

const TITLE = "Source Originality Score — daily.dev";
const DESCRIPTION =
  "Who breaks the story first on daily.dev — and who's just an echo chamber? Bayesian-shrunk scoop rates, lag analysis, and topic timelines.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s · Source Originality Score",
  },
  description: DESCRIPTION,
  applicationName: "Source Originality Score",
  keywords: [
    "daily.dev",
    "originality score",
    "scoop",
    "echo chamber",
    "developer news",
    "story leaderboard",
    "hackathon",
  ],
  authors: [{ name: "Built for daily.dev's 2026 Public API Hackathon" }],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Source Originality Score",
    images: [
      {
        url: `${SITE_URL}og.png`,
        width: 1200,
        height: 630,
        alt: "Source Originality Score — who breaks the story first on daily.dev",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE_URL}og.png`],
  },
  icons: {
    icon: `${BASE_PATH}/favicon.svg`,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-line bg-bg/80 backdrop-blur sticky top-0 z-30">
            <div className="px-4 py-3 flex items-center gap-4 sm:gap-6">
              <Link
                href="/"
                prefetch
                className="font-semibold tracking-tight text-ink hover:text-accent transition-colors duration-150 flex items-center gap-2"
                aria-label="Source Originality Score — home"
              >
                <span
                  aria-hidden
                  className="inline-block w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_10px_rgba(255,46,106,0.7)]"
                />
                <span className="hidden sm:inline">Source Originality Score</span>
                <span className="sm:hidden">SOS</span>
              </Link>
              <nav className="flex items-center gap-3 sm:gap-4 text-sm text-ink-muted">
                <Link href="/" prefetch className="hover:text-ink transition-colors duration-150">
                  Leaderboard
                </Link>
                <Link href="/about" prefetch className="hover:text-ink transition-colors duration-150">
                  About
                </Link>
              </nav>
              <a
                href={SIBLING_URL}
                className="ml-auto hidden md:inline-flex items-center gap-1.5 rounded-md border border-line/70 bg-bg-elevated/60 px-2.5 py-1 text-xs text-ink-muted hover:text-ink hover:border-[#ff5b1f]/60 transition-colors duration-150"
                title="Sibling experiment: cluster map of source personalities"
              >
                <span
                  aria-hidden
                  className="inline-block w-1.5 h-1.5 rounded-full bg-[#ff5b1f]"
                />
                <span>Bias Atlas</span>
                <span aria-hidden>→</span>
              </a>
              <a
                href={SIBLING_URL}
                className="ml-auto md:hidden text-xs text-ink-muted hover:text-accent transition-colors duration-150"
                title="Sibling experiment"
                aria-label="Source Bias Atlas"
              >
                Bias Atlas →
              </a>
            </div>
          </header>
          <main className="flex-1 min-h-0">{children}</main>
          <Footer
            siblingHref={SIBLING_URL}
            siblingLabel="Source Bias Atlas"
            projectName="Source Originality Score"
            githubRepo="https://github.com/buger/source-originality-score"
          />
        </div>
      </body>
    </html>
  );
}
