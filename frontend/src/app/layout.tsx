import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import localFont from "next/font/local";
import { BackendUserProvider } from "@/components/auth/backend-user-provider";
import "./globals.css";

// Self-hosted variable fonts (SIL Open Font License, see ./fonts/LICENSE-*.txt).
// Newsreader carries an optical-size axis, so large headlines get finer detail.
const newsreader = localFont({
  variable: "--font-newsreader",
  display: "swap",
  src: [
    {
      path: "./fonts/newsreader-latin-opsz-normal.woff2",
      style: "normal",
      weight: "200 800",
    },
    {
      path: "./fonts/newsreader-latin-opsz-italic.woff2",
      style: "italic",
      weight: "200 800",
    },
  ],
});

const schibsted = localFont({
  variable: "--font-schibsted",
  display: "swap",
  src: [
    {
      path: "./fonts/schibsted-grotesk-latin-wght-normal.woff2",
      style: "normal",
      weight: "400 900",
    },
  ],
});

const geistMono = localFont({
  variable: "--font-geist-mono",
  display: "swap",
  src: [
    {
      path: "./fonts/geist-mono-latin-wght-normal.woff2",
      style: "normal",
      weight: "100 900",
    },
  ],
});

export const metadata: Metadata = {
  title: "ClauseSphere – AI contract intelligence",
  description:
    "ClauseSphere turns complex agreements into structured, evidence-backed intelligence. Analyze payment terms, liability provisions and risks across multiple contracts with a supervised multi-agent system.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider signInUrl="/auth" signInFallbackRedirectUrl="/dashboard">
      <html
        lang="en"
        className={`${newsreader.variable} ${schibsted.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="flex min-h-full flex-col">
          <BackendUserProvider>{children}</BackendUserProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}