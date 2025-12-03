import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../../../../../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "your_secret_key_here";

export async function POST(request) {
    try {
        const { email, password } = await request.json();

        // 🧩 Validate input
        if (!email || !password) {
            return NextResponse.json(
                { success: false, message: "Email and password are required." },
                { status: 400 }
            );
        }

        // 🔍 Check if user exists
        const userResult = await pool.query(
            "SELECT id, name, email, password_hash, role FROM users WHERE email = $1",
            [email]
        );

        if (userResult.rows.length === 0) {
            return NextResponse.json(
                { success: false, message: "Invalid email or password." },
                { status: 401 }
            );
        }

        const user = userResult.rows[0];

        // 🔒 Compare passwords
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return NextResponse.json(
                { success: false, message: "Invalid email or password." },
                { status: 401 }
            );
        }

        // 🎟️ Create JWT token
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: "7d" } // valid for 7 days
        );

        // 🧁 Store token in HTTP-only cookie
        const response = NextResponse.json({
            success: true,
            message: "Login successful.",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            token, // optional — for API/mobile usage
        });

        response.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 7 * 24 * 60 * 60, // 7 days
        });

        return response;
    } catch (error) {
        console.error("Error logging in user:", error);
        return NextResponse.json(
            { success: false, error: "Failed to login user." },
            { status: 500 }
        );
    }
}
