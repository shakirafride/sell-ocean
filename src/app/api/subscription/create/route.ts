import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId, planId, paypalOrderId, payerEmail, amount } = body;

        console.log('Creating subscription with data:', { userId, planId, paypalOrderId, payerEmail, amount });

        if (!userId || !planId) {
            return NextResponse.json(
                { error: 'User ID and Plan ID are required' },
                { status: 400 }
            );
        }

        if (!paypalOrderId) {
            return NextResponse.json(
                { error: 'PayPal Order ID is required' },
                { status: 400 }
            );
        }

        // Get plan details
        const planResult = await pool.query(
            'SELECT * FROM subscription_plans WHERE id = $1',
            [planId]
        );

        if (planResult.rows.length === 0) {
            return NextResponse.json(
                { error: 'Plan not found' },
                { status: 404 }
            );
        }

        const plan = planResult.rows[0];

        // Calculate period end (30 days from now)
        const periodStart = new Date();
        const periodEnd = new Date();
        periodEnd.setDate(periodEnd.getDate() + 30);

        // Cancel any existing active subscriptions
        await pool.query(
            `UPDATE user_subscriptions 
             SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $1 AND status = 'active'`,
            [userId]
        );

        // Create new subscription (use paypalOrderId as subscription ID for one-time payments)
        const result = await pool.query(
            `INSERT INTO user_subscriptions 
             (user_id, plan_id, paypal_subscription_id, status, current_period_start, current_period_end)
             VALUES ($1, $2, $3, 'active', $4, $5)
             RETURNING *`,
            [userId, planId, paypalOrderId, periodStart, periodEnd]
        );

        console.log('Subscription created:', result.rows[0]);

        // Record first payment
        await pool.query(
            `INSERT INTO subscription_payments 
             (subscription_id, user_id, paypal_payment_id, amount, currency, payment_status, billing_period_start, billing_period_end)
             VALUES ($1, $2, $3, $4, $5, 'completed', $6, $7)`,
            [result.rows[0].id, userId, paypalOrderId, amount || plan.price, plan.currency, periodStart, periodEnd]
        );

        console.log('Payment recorded successfully');

        return NextResponse.json({
            success: true,
            subscription: result.rows[0],
            message: 'Subscription created successfully'
        });

    } catch (error: any) {
        console.error('Create subscription error:', error);
        return NextResponse.json(
            { 
                error: 'Failed to create subscription',
                details: error.message 
            },
            { status: 500 }
        );
    }
}
