import type { Metadata } from "next";
import { NewCycleScreen } from "@/app/_components/new-cycle/new-cycle-screen";

export const metadata: Metadata = {
  title: "New cycle | ampCAP",
  description: "Start a billing cycle with a start date and meter reading.",
};

export default function NewCyclePage() {
  return <NewCycleScreen />;
}
