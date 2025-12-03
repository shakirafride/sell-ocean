import { NextResponse } from "next/server";
import pool from '../../../../../config/db.js';
import { withCache } from '@/lib/cache';

export async function GET(request) {
    try {
        // Cache latest products for 2 minutes
        const products = await withCache(
            'products_latest',
            async () => {
                const result = await pool.query(
                    `SELECT id, title, price, description, preview_url, live_demo_url, category_id, created_at
                     FROM products 
                     WHERE status = 'approved'
                     ORDER BY created_at DESC 
                     LIMIT 30`
                );
                return result.rows;
            },
            120 // 2 minutes
        );

        return NextResponse.json(
            { products },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=240',
                },
            }
        );
    } catch (error) {
        console.error('Error fetching latest products:', error);
        return NextResponse.json({ error: 'Failed to fetch latest products' }, { status: 500 });
    }
}