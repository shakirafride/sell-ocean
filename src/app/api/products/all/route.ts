import { NextResponse } from "next/server";
import pool from "../../../../../config/db.js";
import { withCache } from '@/lib/cache';
import { checkRateLimit } from '@/lib/rateLimit';

export async function GET(req) {
    try {
        // Rate limiting - prevent abuse
        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
        const { allowed, remaining } = checkRateLimit(ip);

        if (!allowed) {
            return NextResponse.json(
                { error: 'Too many requests. Please try again later.' },
                {
                    status: 429,
                    headers: {
                        'X-RateLimit-Remaining': '0',
                        'Retry-After': '60',
                    }
                }
            );
        }

        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get("page")) || 1;
        const limit = Math.min(parseInt(searchParams.get("limit")) || 24, 100); // Max 100 per page
        const categoryIdsParam = searchParams.get("categoryIds");

        // Build cache key
        const cacheKey = `products_all_${page}_${limit}_${categoryIdsParam || 'all'}`;

        // Cache for 5 minutes
        const result = await withCache(
            cacheKey,
            async () => {
                // Build WHERE clause dynamically
                let whereClause = "WHERE status = 'approved'";
                let queryParams = [];

                if (categoryIdsParam) {
                    const categoryIds = categoryIdsParam.split(",").map((id) => id.trim());
                    const placeholders = categoryIds.map((_, i) => `$${i + 1}`).join(", ");
                    whereClause += ` AND category_id IN (${placeholders})`;
                    queryParams = [...categoryIds];
                }

                // Count total products (with optional filter)
                const countQuery = `SELECT COUNT(*) FROM products ${whereClause}`;
                const countResult = await pool.query(countQuery, queryParams);
                const totalProducts = parseInt(countResult.rows[0].count);

                // Pagination
                const offset = (page - 1) * limit;
                const paginatedParams = [...queryParams, limit, offset];
                const limitIndex = queryParams.length + 1;
                const offsetIndex = queryParams.length + 2;

                // Select only needed fields for better performance
                const productsQuery = `
                    SELECT id, title, price, description, preview_url, live_demo_url, 
                           category_id, created_at
                    FROM products
                    ${whereClause}
                    ORDER BY created_at DESC
                    LIMIT $${limitIndex} OFFSET $${offsetIndex}
                `;

                const productsResult = await pool.query(productsQuery, paginatedParams);
                const totalPages = Math.ceil(totalProducts / limit);

                return {
                    success: true,
                    pagination: {
                        currentPage: page,
                        totalPages,
                        totalProducts,
                        nextPage: page < totalPages ? page + 1 : false,
                        prevPage: page > 1 ? page - 1 : false,
                    },
                    products: productsResult.rows,
                };
            },
            300 // 5 minutes
        );

        return NextResponse.json(result, {
            headers: {
                'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
                'X-RateLimit-Remaining': remaining.toString(),
            },
        });
    } catch (error) {
        console.error("Error fetching products:", error);
        return NextResponse.json(
            { success: false, message: "Server error", error: error.message },
            { status: 500 }
        );
    }
}
