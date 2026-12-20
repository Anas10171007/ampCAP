import { PrismaAdapter } from "@auth/prisma-adapter";
import { cookies } from "next/headers";
import NextAuth from "next-auth";
import type { AdapterUser } from "next-auth/adapters";
import Google from "next-auth/providers/google";
import { HOUSEHOLD_COOKIE } from "@/app/_lib/household-cookie";
import { createHouseholdUser } from "@/app/_lib/household-store";
import { prisma } from "@/app/_lib/prisma";

const adapter = {
  ...PrismaAdapter(prisma),
  async createUser(user: AdapterUser) {
    const cookieStore = await cookies();
    return createHouseholdUser({
      user,
      householdCookie: cookieStore.get(HOUSEHOLD_COOKIE)?.value,
    });
  },
};

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter,
  providers: [Google],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});
