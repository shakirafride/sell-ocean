import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../../../../../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "your_secret_key_here"; // 🔒 Replace in .env.local

export async function POST(request) {
    try {
        const { name, email, password } = await request.json();

        // 🧩 Validate input
        if (!name || !email || !password) {
            return NextResponse.json(
                { success: false, message: "All fields are required." },
                { status: 400 }
            );
        }

        // 🔍 Check if user already exists
        const existingUser = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (existingUser.rows.length > 0) {
            return NextResponse.json(
                { success: false, message: "User already exists." },
                { status: 400 }
            );
        }

        // 🔒 Hash the password
        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        // 💾 Insert new user
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role, created_at`,
            [name, email, password_hash]
        );

        const user = result.rows[0];

        // 🎟️ Generate JWT token for session
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        // ✅ Return success with token
        return NextResponse.json(
            {
                success: true,
                message: "User registered successfully.",
                user,
                token,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error registering user:", error);
        return NextResponse.json(
            { success: false, error: "Failed to register user." },
            { status: 500 }
        );
    }
}
