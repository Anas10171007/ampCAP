import type { Metadata } from "next";
import { WhatIfScreen } from "@/app/_components/what-if/what-if-screen";

export const metadata: Metadata = {
  title: "What if | ampCAP",
  description: "Simulate appliance changes against the current billing cycle.",
};

export default function WhatIfPage() {
  return <WhatIfScreen />;
}
