import { NextResponse } from "next/server";
import pool from '../../../../../config/db.js';
import { withCache } from '@/lib/cache';

export async function GET(request, { params }) {
    const { id } = await params;

    try {
        // Cache product details for 10 minutes
        const product = await withCache(
            `product_${id}`,
            async () => {
                const result = await pool.query(
                    'SELECT * FROM products WHERE id = $1 AND status = $2',
                    [id, 'approved']
                );

                if (result.rows.length === 0) {
                    return null;
                }

                return result.rows[0];
            },
            600 // 10 minutes
        );

        if (!product) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { product },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
                },
            }
        );
    } catch (error) {
        console.error('Error fetching product by id:', error);
        return NextResponse.json(
            { error: 'Failed to fetch product' },
            { status: 500 }
        );
    }
}
