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

        // Get purchase stats
        const purchaseStatsQuery = `
            SELECT 
                COUNT(id) as total_purchases,
                SUM(amount) as total_spent
            FROM user_payments
            WHERE user_id = $1
            AND payment_status = 'completed'
        `;
        const purchaseStats = await pool.query(purchaseStatsQuery, [userId]);

        // Get subscription info
        const subscriptionQuery = `
            SELECT 
                us.id,
                us.status,
                sp.name as plan_name,
                sp.download_limit,
                us.current_period_start,
                us.current_period_end
            FROM user_subscriptions us
            LEFT JOIN subscription_plans sp ON us.plan_id = sp.id
            WHERE us.user_id = $1
            AND us.status = 'active'
            AND us.current_period_end > NOW()
            ORDER BY us.created_at DESC
            LIMIT 1
        `;
        const subscriptionResult = await pool.query(subscriptionQuery, [userId]);
        const subscription = subscriptionResult.rows[0];

        // Get downloads this month
        let downloadsThisMonth = 0;
        let downloadsRemaining = 0;

        if (subscription) {
            const downloadsQuery = `
                SELECT COUNT(*) as count
                FROM user_downloads
                WHERE user_id = $1
                AND subscription_id = $2
                AND downloaded_at >= $3
                AND downloaded_at <= $4
            `;
            const downloadsResult = await pool.query(downloadsQuery, [
                userId,
                subscription.id,
                subscription.current_period_start,
                subscription.current_period_end
            ]);
            
            downloadsThisMonth = parseInt(downloadsResult.rows[0].count || 0);
            
            if (subscription.download_limit === -1) {
                downloadsRemaining = -1; // Unlimited
            } else {
                downloadsRemaining = Math.max(0, subscription.download_limit - downloadsThisMonth);
            }
        }

        // Get recent purchases
        const recentPurchasesQuery = `
            SELECT 
                p.title as product_name,
                up.amount,
                up.created_at as purchased_at
            FROM user_payments up
            LEFT JOIN products p ON up.product_id = p.id
            WHERE up.user_id = $1
            AND up.payment_status = 'completed'
            ORDER BY up.created_at DESC
            LIMIT 5
        `;
        const recentPurchases = await pool.query(recentPurchasesQuery, [userId]);

        return NextResponse.json({
            success: true,
            activity: {
                totalPurchases: parseInt(purchaseStats.rows[0].total_purchases || 0),
                totalSpent: parseFloat(purchaseStats.rows[0].total_spent || 0),
                activeSubscription: !!subscription,
                subscriptionPlan: subscription?.plan_name || null,
                downloadsThisMonth,
                downloadsRemaining,
                recentPurchases: recentPurchases.rows
            }
        });

    } catch (error) {
        console.error('Error fetching user activity:', error);
        return NextResponse.json(
            { error: 'Failed to fetch user activity' },
            { status: 500 }
        );
    }
}
