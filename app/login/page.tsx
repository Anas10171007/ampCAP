import type { Metadata } from "next";
import { AuthShell } from "@/app/_components/auth/auth-shell";
import { GoogleSignInButton } from "@/app/_components/auth/google-sign-in-button";

export const metadata: Metadata = {
  title: "Sign in — ampCAP",
};

export default function LoginPage() {
  return (
    <AuthShell eyebrow="Account" title="Sign in">
      <div className="space-y-5">
        <p className="font-body text-sm leading-relaxed text-amp-grey">
          Sign in with Google to save this household and its data to your
          account.
        </p>

        <GoogleSignInButton />

        <p className="border-t border-amp-line pt-4 font-body text-xs leading-relaxed text-amp-grey">
          First sign-in attaches the household on this browser. Later sign-ins
          load the household saved to your account.
        </p>
      </div>
    </AuthShell>
  );
}
