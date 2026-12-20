import type { Metadata } from "next";
import { DashboardScreen } from "@/app/_components/dashboard/dashboard-screen";

export const metadata: Metadata = {
  title: "Dashboard | ampCAP",
  description: "Forecast household electricity use in kWh.",
};

export default function DashboardPage() {
  return <DashboardScreen />;
}
