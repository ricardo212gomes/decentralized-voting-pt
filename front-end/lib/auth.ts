import { getServerSession } from "next-auth";
import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),

    {
      id: "amagov",
      name: "Autenticação.gov",
      type: "oauth",
      wellKnown: `${process.env.CMD_ISSUER}/.well-known/openid-configuration`,
      authorization: {
        params: {
          scope: "openid profile email",
        },
      },
      idToken: true,
      checks: ["pkce", "state"],

      clientId: process.env.CMD_CLIENT_ID!,
      clientSecret: process.env.CMD_CLIENT_SECRET!,

      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name ?? `${profile.given_name ?? ""} ${profile.family_name ?? ""}`,
          email: profile.email,
          image: null,
        };
      },
    },
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, profile, account }) {
      if (account?.provider === "amagov" && profile) {
        token.sub = profile.sub;
      }
      return token;
    },

    async session({ session, token }) {
      if (token?.sub) {
        // session.user.id = token.sub; // vou usar isto?
      }
      return session;
    },
  },
};

export const getSession = () => getServerSession(authOptions);
