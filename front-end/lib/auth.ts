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

      authorization: {
        url: "https://preprod.autenticacao.gov.pt/OAuth/AskAuthorization",
        params: {
          response_type: "code",
          scope: "openid profile email",
        },
      },

      token: {
        url: "https://preprod.autenticacao.gov.pt/OAuth/AccessToken",
      },

      userinfo: {
        url: "https://preprod.autenticacao.gov.pt/OAuth/UserInfo",
      },

      clientId: process.env.CMD_CLIENT_ID!,
      clientSecret: process.env.CMD_CLIENT_SECRET!,

      checks: ["pkce", "state"],
      idToken: true,

      profile(profile) {
        return {
          id: profile.sub ?? profile.id,
          name: profile.name ?? `${profile.given_name ?? ""} ${profile.family_name ?? ""}`.trim(),
          email: profile.email ?? null,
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
