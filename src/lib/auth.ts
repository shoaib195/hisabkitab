import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validations/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { DUMMY_HASH } from "@/lib/security";
import { getAuthUser, isSessionMatch } from "@/lib/user-exists";
import { rotateUserSession } from "@/lib/user-session";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "EMAIL_NOT_VERIFIED";
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string | null;
      emailVerified?: Date | null;
    };
    sessionId?: string;
  }

  interface User {
    emailVerified?: Date | null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
        });

        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase();
        const rate = await checkRateLimit(`login:${email}`, 8, 15 * 60 * 1000);
        if (!rate.allowed) return null;

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (!user) {
          await bcrypt.compare(parsed.data.password, DUMMY_HASH);
          return null;
        }

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!valid) return null;

        if (!user.emailVerified) {
          throw new EmailNotVerifiedError();
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          // Avoid stuffing base64 avatars into the JWT cookie
          image:
            user.image && !user.image.startsWith("data:")
              ? user.image
              : null,
          emailVerified: user.emailVerified,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user?.id) {
        token.id = user.id;
        token.emailVerified = user.emailVerified;
        token.sid = await rotateUserSession(user.id);
      }

      const userId = (token.id ?? token.sub) as string | undefined;
      if (!userId) return null;

      const live = await getAuthUser(userId);
      if (!live) return null;
      if (!isSessionMatch(token.sid, live.sessionId)) return null;

      if (trigger === "update" && session) {
        if (session.name) token.name = session.name;
        if (session.image !== undefined) token.picture = session.image;
        if (session.email) token.email = session.email;
      }

      // Avatars are stored as base64 data URLs (up to 1MB). Never persist them
      // in the JWT cookie — it would exceed browser cookie size limits.
      if (typeof token.picture === "string" && token.picture.startsWith("data:")) {
        delete token.picture;
      }

      return token;
    },
    async session({ session, token }) {
      if (!token?.id) {
        return { ...session, user: { ...session.user, id: "", email: "", name: "" } };
      }
      session.sessionId = String(token.sid ?? "");
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.emailVerified = (token.emailVerified as Date | null) ?? null;
        if (token.name) session.user.name = token.name as string;
        if (token.email) session.user.email = token.email as string;
        if (token.picture !== undefined) {
          session.user.image = token.picture as string | null;
        }
      }
      return session;
    },
  },
  trustHost: true,
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHORIZED");
  }
  return session.user;
}
