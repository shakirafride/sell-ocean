import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

const PAYPAL_API = process.env.NEXT_PUBLIC_PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
const PAYPAL_SECRET = process.env.PAYPAL_SECRET;

async function getPayPalAccessToken() {
    const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
    
    const response = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    });

    const data = await response.json();
    return data.access_token;
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { subscriptionId, userId, planId } = body;

        if (!subscriptionId || !userId || !planId) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Get subscription details from PayPal
        const accessToken = await getPayPalAccessToken();
        
        const subscriptionResponse = await fetch(
            `${PAYPAL_API}/v1/billing/subscriptions/${subscriptionId}`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        if (!subscriptionResponse.ok) {
            return NextResponse.json(
                { error: 'Failed to verify subscription with PayPal' },
                { status: 400 }
            );
        }

        const paypalSubscription = await subscriptionResponse.json();

        if (paypalSubscription.status !== 'ACTIVE') {
            return NextResponse.json(
                { error: 'Subscription is not active' },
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

        // Calculate period dates
        const periodStart = new Date();
        const periodEnd = new Date();
        if (plan.billing_cycle === 'yearly') {
            periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        } else {
            periodEnd.setMonth(periodEnd.getMonth() + 1);
        }

        // Cancel any existing active subscriptions
        await pool.query(
            `UPDATE user_subscriptions 
             SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $1 AND status = 'active'`,
            [userId]
        );

        // Create new subscription in database
        const result = await pool.query(
            `INSERT INTO user_subscriptions 
             (user_id, plan_id, paypal_subscription_id, paypal_plan_id, status, current_period_start, current_period_end)
             VALUES ($1, $2, $3, $4, 'active', $5, $6)
             RETURNING *`,
            [userId, planId, subscriptionId, paypalSubscription.plan_id, periodStart, periodEnd]
        );

        // Record first payment
        await pool.query(
            `INSERT INTO subscription_payments 
             (subscription_id, user_id, paypal_payment_id, amount, currency, payment_status, billing_period_start, billing_period_end)
             VALUES ($1, $2, $3, $4, $5, 'completed', $6, $7)`,
            [result.rows[0].id, userId, subscriptionId, plan.price, plan.currency, periodStart, periodEnd]
        );

        return NextResponse.json({
            success: true,
            subscription: result.rows[0],
            message: 'Recurring subscription activated successfully'
        });

    } catch (error: any) {
        console.error('Activate recurring subscription error:', error);
        return NextResponse.json(
            { error: 'Failed to activate subscription', details: error.message },
            { status: 500 }
        );
    }
}
