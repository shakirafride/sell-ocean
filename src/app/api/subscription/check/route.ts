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

        // Use the database function to check subscription
        const result = await pool.query(
            'SELECT * FROM check_user_subscription($1)',
            [userId]
        );

        if (result.rows.length === 0 || !result.rows[0].has_active_subscription) {
            return NextResponse.json({
                hasActiveSubscription: false,
                planName: null,
                downloadsRemaining: 0,
                periodEnd: null
            });
        }

        const subscription = result.rows[0];

        return NextResponse.json({
            hasActiveSubscription: subscription.has_active_subscription,
            planName: subscription.plan_name,
            downloadsRemaining: subscription.downloads_remaining,
            periodEnd: subscription.period_end
        });

    } catch (error) {
        console.error('Check subscription error:', error);
        return NextResponse.json(
            { error: 'Failed to check subscription' },
            { status: 500 }
        );
    }
}
