// src/app/api/auth/[...nextauth]/route.js
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import pool from "../../../../../config/db"; // adjust if needed

const authOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                try {
                    if (!credentials?.email || !credentials?.password) {
                        throw new Error("Email and password are required");
                    }

                    // Check if user exists
                    const result = await pool.query(
                        "SELECT id, name, email, password_hash, role FROM users WHERE email = $1",
                        [credentials.email]
                    );

                    if (result.rows.length === 0) {
                        throw new Error("Invalid email or password");
                    }

                    const user = result.rows[0];

                    // Verify password
                    const isValid = await bcrypt.compare(credentials.password, user.password_hash);

                    if (!isValid) {
                        throw new Error("Invalid email or password");
                    }

                    // Return user object
                    return {
                        id: user.id.toString(),
                        name: user.name,
                        email: user.email,
                        role: user.role,
                    };
                } catch (error) {
                    console.error("Authorization error:", error);
                    return null;
                }
            }
        }),
    ],

    pages: {
        signIn: "/signin",
    },

    callbacks: {
        async signIn({ user, account }) {
            try {
                // Only for Google OAuth - check/create user
                if (account?.provider === "google") {
                    const result = await pool.query("SELECT * FROM users WHERE email=$1", [
                        user.email,
                    ]);

                    if (result.rows.length === 0) {
                        await pool.query(
                            `INSERT INTO users (name, email, avatar_url, password_hash)
                             VALUES ($1, $2, $3, '')`,
                            [user.name, user.email, user.image]
                        );
                    }
                }

                return true;
            } catch (err) {
                console.error("SignIn error:", err);
                return false;
            }
        },

        async jwt({ token, user }) {
            if (user) {
                const res = await pool.query("SELECT id, role FROM users WHERE email=$1", [
                    user.email,
                ]);
                if (res.rows[0]) {
                    token.id = res.rows[0].id;
                    token.role = res.rows[0].role;
                }
            }
            return token;
        },

        async session({ session, token }) {
            if (token) {
                session.user.id = token.id;
                session.user.role = token.role;
            }
            return session;
        },
    },

    session: {
        strategy: "jwt",
    },

    secret: process.env.NEXTAUTH_SECRET,
    debug: process.env.NODE_ENV === "development",
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
