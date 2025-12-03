import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json(
                { error: 'User ID is required' },
                { status: 400 }
            );
        }

        // Get all purchased products
        const purchasesQuery = `
            SELECT 
                up.id,
                up.product_id,
                p.title as product_name,
                p.product_type,
                p.file_url,
                up.amount,
                up.currency,
                up.created_at as purchased_at
            FROM user_payments up
            LEFT JOIN products p ON up.product_id = p.id
            WHERE up.user_id = $1
            AND up.payment_status = 'completed'
            ORDER BY up.created_at DESC
        `;
        const purchasesResult = await pool.query(purchasesQuery, [userId]);

        // Get stats
        const statsQuery = `
            SELECT 
                COUNT(id) as total_purchases,
                SUM(amount) as total_spent,
                COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as recent_downloads
            FROM user_payments
            WHERE user_id = $1
            AND payment_status = 'completed'
        `;
        const statsResult = await pool.query(statsQuery, [userId]);

        return NextResponse.json({
            success: true,
            purchases: purchasesResult.rows,
            stats: {
                totalPurchases: parseInt(statsResult.rows[0].total_purchases || 0),
                totalSpent: parseFloat(statsResult.rows[0].total_spent || 0),
                recentDownloads: parseInt(statsResult.rows[0].recent_downloads || 0)
            }
        });

    } catch (error) {
        console.error('Error fetching purchased products:', error);
        return NextResponse.json(
            { error: 'Failed to fetch purchased products' },
            { status: 500 }
        );
    }
}
