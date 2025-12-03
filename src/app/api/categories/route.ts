import { NextResponse } from 'next/server';
import pool from '../../../../config/db.js';
import { withCache } from '@/lib/cache';

export async function GET(request) {
    try {
        // Cache categories for 30 minutes (rarely change)
        const categories = await withCache(
            'categories_all',
            async () => {
                const result = await pool.query(
                    'SELECT id, name, slug, img FROM categories ORDER BY name ASC'
                );
                return result.rows;
            },
            1800 // 30 minutes
        );

        return NextResponse.json(
            { categories },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
                },
            }
        );
    } catch (error) {
        console.error('Error fetching categories:', error);
        return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
    }
}