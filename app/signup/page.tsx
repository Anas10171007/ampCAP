import type { Metadata } from "next";
import { AuthForm } from "@/app/_components/auth/auth-form";
import { AuthShell } from "@/app/_components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Create account — ampCAP",
};

export default function SignupPage() {
  return (
    <AuthShell eyebrow="Account" title="Create account">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
