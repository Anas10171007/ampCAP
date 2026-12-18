import type { Metadata } from "next";
import { AuthForm } from "@/app/_components/auth/auth-form";
import { AuthShell } from "@/app/_components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Log in — ampCAP",
};

export default function LoginPage() {
  return (
    <AuthShell eyebrow="Account" title="Log in">
      <AuthForm mode="login" />
    </AuthShell>
  );
}
