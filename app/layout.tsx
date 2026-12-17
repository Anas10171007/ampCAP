import type { Metadata } from "next";
import { Archivo, Big_Shoulders } from "next/font/google";
import { GrainOverlay } from "./_components/grain-overlay";
import "./globals.css";

const displayFont = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  display: "swap",
});

const bodyFont = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ampCAP",
  description: "Forecast household electricity use in kWh.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-amp-black font-body text-amp-white">
        <GrainOverlay />
        {children}
      </body>
    </html>
  );
}
