import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId, productId } = body;

        if (!userId || !productId) {
            return NextResponse.json(
                { error: 'User ID and Product ID are required' },
                { status: 400 }
            );
        }

        // Check if user has active subscription
        const subCheck = await pool.query(
            'SELECT * FROM check_user_subscription($1)',
            [userId]
        );

        if (subCheck.rows.length === 0 || !subCheck.rows[0].has_active_subscription) {
            return NextResponse.json(
                { error: 'No active subscription found' },
                { status: 403 }
            );
        }

        const subscription = subCheck.rows[0];

        // Check download limit (if not unlimited)
        if (subscription.downloads_remaining !== -1 && subscription.downloads_remaining <= 0) {
            return NextResponse.json(
                { error: 'Download limit reached for this billing period' },
                { status: 403 }
            );
        }

        // Get active subscription ID
        const activeSubResult = await pool.query(
            `SELECT id FROM user_subscriptions 
             WHERE user_id = $1 AND status = 'active' 
             AND current_period_end > NOW()
             ORDER BY created_at DESC LIMIT 1`,
            [userId]
        );

        if (activeSubResult.rows.length === 0) {
            return NextResponse.json(
                { error: 'No active subscription found' },
                { status: 403 }
            );
        }

        const subscriptionId = activeSubResult.rows[0].id;

        // Record the download
        await pool.query(
            `INSERT INTO user_downloads (user_id, product_id, subscription_id)
             VALUES ($1, $2, $3)`,
            [userId, productId, subscriptionId]
        );

        // Get product file URL
        const productResult = await pool.query(
            'SELECT file_url, title FROM products WHERE id = $1',
            [productId]
        );

        if (productResult.rows.length === 0) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            fileUrl: productResult.rows[0].file_url,
            productTitle: productResult.rows[0].title,
            downloadsRemaining: subscription.downloads_remaining === -1 
                ? -1 
                : subscription.downloads_remaining - 1
        });

    } catch (error) {
        console.error('Download error:', error);
        return NextResponse.json(
            { error: 'Failed to process download' },
            { status: 500 }
        );
    }
}
