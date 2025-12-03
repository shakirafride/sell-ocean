import { NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';
import { withCache } from '@/lib/cache';

export async function GET() {
    try {
        // Cache plans for 30 minutes (rarely change)
        const plans = await withCache(
            'subscription_plans',
            async () => {
                const result = await pool.query(
                    `SELECT id, name, slug, description, price, currency, billing_cycle, download_limit, features
                     FROM subscription_plans
                     WHERE is_active = true
                     ORDER BY price ASC`
                );
                return result.rows;
            },
            1800 // 30 minutes
        );

        return NextResponse.json(
            { 
                success: true,
                plans 
            },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
                },
            }
        );
    } catch (error) {
        console.error('Get plans error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch plans' },
            { status: 500 }
        );
    }
}
