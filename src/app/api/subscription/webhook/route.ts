import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

const PAYPAL_API = process.env.NEXT_PUBLIC_PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
const PAYPAL_SECRET = process.env.PAYPAL_SECRET;
const PAYPAL_WEBHOOK_ID = process.env.PAYPAL_WEBHOOK_ID;

async function verifyWebhook(headers: any, body: any) {
    const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
    
    const tokenResponse = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    });

    const { access_token } = await tokenResponse.json();

    const verifyResponse = await fetch(`${PAYPAL_API}/v1/notifications/verify-webhook-signature`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${access_token}`,
        },
        body: JSON.stringify({
            transmission_id: headers.get('paypal-transmission-id'),
            transmission_time: headers.get('paypal-transmission-time'),
            cert_url: headers.get('paypal-cert-url'),
            auth_algo: headers.get('paypal-auth-algo'),
            transmission_sig: headers.get('paypal-transmission-sig'),
            webhook_id: PAYPAL_WEBHOOK_ID,
            webhook_event: body,
        }),
    });

    const verification = await verifyResponse.json();
    return verification.verification_status === 'SUCCESS';
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const headers = request.headers;

        // Verify webhook signature (optional but recommended for production)
        if (PAYPAL_WEBHOOK_ID) {
            const isValid = await verifyWebhook(headers, body);
            if (!isValid) {
                return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
            }
        }

        const eventType = body.event_type;
        const resource = body.resource;

        console.log('PayPal Webhook Event:', eventType);

        switch (eventType) {
            case 'BILLING.SUBSCRIPTION.ACTIVATED':
                // Subscription activated
                await handleSubscriptionActivated(resource);
                break;

            case 'BILLING.SUBSCRIPTION.CANCELLED':
                // Subscription cancelled
                await handleSubscriptionCancelled(resource);
                break;

            case 'BILLING.SUBSCRIPTION.SUSPENDED':
                // Subscription suspended
                await handleSubscriptionSuspended(resource);
                break;

            case 'BILLING.SUBSCRIPTION.EXPIRED':
                // Subscription expired
                await handleSubscriptionExpired(resource);
                break;

            case 'PAYMENT.SALE.COMPLETED':
                // Recurring payment completed
                await handlePaymentCompleted(resource);
                break;

            case 'PAYMENT.SALE.REFUNDED':
                // Payment refunded
                await handlePaymentRefunded(resource);
                break;

            default:
                console.log('Unhandled event type:', eventType);
        }

        return NextResponse.json({ success: true, received: true });

    } catch (error: any) {
        console.error('Webhook error:', error);
        return NextResponse.json(
            { error: 'Webhook processing failed', details: error.message },
            { status: 500 }
        );
    }
}

async function handleSubscriptionActivated(resource: any) {
    const subscriptionId = resource.id;
    
    await pool.query(
        `UPDATE user_subscriptions 
         SET status = 'active', updated_at = CURRENT_TIMESTAMP
         WHERE paypal_subscription_id = $1`,
        [subscriptionId]
    );
}

async function handleSubscriptionCancelled(resource: any) {
    const subscriptionId = resource.id;
    
    await pool.query(
        `UPDATE user_subscriptions 
         SET status = 'cancelled', cancel_at_period_end = true, updated_at = CURRENT_TIMESTAMP
         WHERE paypal_subscription_id = $1`,
        [subscriptionId]
    );
}

async function handleSubscriptionSuspended(resource: any) {
    const subscriptionId = resource.id;
    
    await pool.query(
        `UPDATE user_subscriptions 
         SET status = 'suspended', updated_at = CURRENT_TIMESTAMP
         WHERE paypal_subscription_id = $1`,
        [subscriptionId]
    );
}

async function handleSubscriptionExpired(resource: any) {
    const subscriptionId = resource.id;
    
    await pool.query(
        `UPDATE user_subscriptions 
         SET status = 'expired', updated_at = CURRENT_TIMESTAMP
         WHERE paypal_subscription_id = $1`,
        [subscriptionId]
    );
}

async function handlePaymentCompleted(resource: any) {
    const billingAgreementId = resource.billing_agreement_id;
    const amount = resource.amount.total;
    const currency = resource.amount.currency;
    const paymentId = resource.id;

    // Find subscription
    const subResult = await pool.query(
        'SELECT * FROM user_subscriptions WHERE paypal_subscription_id = $1',
        [billingAgreementId]
    );

    if (subResult.rows.length === 0) {
        console.error('Subscription not found for payment:', billingAgreementId);
        return;
    }

    const subscription = subResult.rows[0];

    // Extend subscription period
    const newPeriodEnd = new Date(subscription.current_period_end);
    const planResult = await pool.query(
        'SELECT billing_cycle FROM subscription_plans WHERE id = $1',
        [subscription.plan_id]
    );

    if (planResult.rows[0].billing_cycle === 'yearly') {
        newPeriodEnd.setFullYear(newPeriodEnd.getFullYear() + 1);
    } else {
        newPeriodEnd.setMonth(newPeriodEnd.getMonth() + 1);
    }

    await pool.query(
        `UPDATE user_subscriptions 
         SET current_period_end = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [newPeriodEnd, subscription.id]
    );

    // Record payment
    await pool.query(
        `INSERT INTO subscription_payments 
         (subscription_id, user_id, paypal_payment_id, amount, currency, payment_status, billing_period_start, billing_period_end)
         VALUES ($1, $2, $3, $4, $5, 'completed', $6, $7)`,
        [subscription.id, subscription.user_id, paymentId, amount, currency, subscription.current_period_end, newPeriodEnd]
    );
}

async function handlePaymentRefunded(resource: any) {
    const paymentId = resource.sale_id;
    
    await pool.query(
        `UPDATE subscription_payments 
         SET payment_status = 'refunded', updated_at = CURRENT_TIMESTAMP
         WHERE paypal_payment_id = $1`,
        [paymentId]
    );
}
