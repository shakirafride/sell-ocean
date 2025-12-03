import { NextRequest, NextResponse } from 'next/server';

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
        const { planId, planName, planPrice, billingCycle } = body;

        if (!planId || !planName || !planPrice) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        const accessToken = await getPayPalAccessToken();

        // Create PayPal billing plan
        const planResponse = await fetch(`${PAYPAL_API}/v1/billing/plans`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
                product_id: planId,
                name: planName,
                description: `${planName} subscription plan`,
                status: 'ACTIVE',
                billing_cycles: [
                    {
                        frequency: {
                            interval_unit: billingCycle === 'yearly' ? 'YEAR' : 'MONTH',
                            interval_count: 1,
                        },
                        tenure_type: 'REGULAR',
                        sequence: 1,
                        total_cycles: 0, // 0 means infinite
                        pricing_scheme: {
                            fixed_price: {
                                value: planPrice.toString(),
                                currency_code: 'USD',
                            },
                        },
                    },
                ],
                payment_preferences: {
                    auto_bill_outstanding: true,
                    setup_fee: {
                        value: '0',
                        currency_code: 'USD',
                    },
                    setup_fee_failure_action: 'CONTINUE',
                    payment_failure_threshold: 3,
                },
            }),
        });

        if (!planResponse.ok) {
            const error = await planResponse.json();
            console.error('PayPal plan creation error:', error);
            return NextResponse.json(
                { error: 'Failed to create PayPal plan', details: error },
                { status: 500 }
            );
        }

        const paypalPlan = await planResponse.json();

        // Create subscription
        const subscriptionResponse = await fetch(`${PAYPAL_API}/v1/billing/subscriptions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
                plan_id: paypalPlan.id,
                application_context: {
                    brand_name: 'SellOcean',
                    locale: 'en-US',
                    shipping_preference: 'NO_SHIPPING',
                    user_action: 'SUBSCRIBE_NOW',
                    return_url: `${process.env.NEXT_PUBLIC_BASE_URL}/pricing?success=true`,
                    cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/pricing?cancelled=true`,
                },
            }),
        });

        if (!subscriptionResponse.ok) {
            const error = await subscriptionResponse.json();
            console.error('PayPal subscription creation error:', error);
            return NextResponse.json(
                { error: 'Failed to create subscription', details: error },
                { status: 500 }
            );
        }

        const subscription = await subscriptionResponse.json();

        return NextResponse.json({
            success: true,
            subscriptionId: subscription.id,
            approvalUrl: subscription.links.find((link: any) => link.rel === 'approve')?.href,
            paypalPlanId: paypalPlan.id,
        });

    } catch (error: any) {
        console.error('Create recurring subscription error:', error);
        return NextResponse.json(
            { error: 'Failed to create recurring subscription', details: error.message },
            { status: 500 }
        );
    }
}
