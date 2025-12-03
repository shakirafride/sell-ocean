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
        const { productId, productTitle, productPrice, userId } = body;

        if (!productId || !productTitle || !productPrice) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        const accessToken = await getPayPalAccessToken();

        // Create PayPal order
        const orderResponse = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
                intent: 'CAPTURE',
                purchase_units: [
                    {
                        reference_id: productId,
                        description: productTitle,
                        amount: {
                            currency_code: 'USD',
                            value: parseFloat(productPrice).toFixed(2),
                        },
                    },
                ],
                application_context: {
                    brand_name: 'SellOcean',
                    locale: 'en-US',
                    landing_page: 'NO_PREFERENCE',
                    shipping_preference: 'NO_SHIPPING',
                    user_action: 'PAY_NOW',
                    return_url: `${process.env.NEXT_PUBLIC_BASE_URL}/product/${productId}?payment=success`,
                    cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/product/${productId}?payment=cancelled`,
                },
            }),
        });

        if (!orderResponse.ok) {
            const error = await orderResponse.json();
            console.error('PayPal order creation error:', error);
            return NextResponse.json(
                { error: 'Failed to create PayPal order', details: error },
                { status: 500 }
            );
        }

        const order = await orderResponse.json();

        // Get approval URL
        const approvalUrl = order.links.find((link: any) => link.rel === 'approve')?.href;

        return NextResponse.json({
            success: true,
            orderId: order.id,
            approvalUrl,
        });

    } catch (error: any) {
        console.error('Create product order error:', error);
        return NextResponse.json(
            { error: 'Failed to create order', details: error.message },
            { status: 500 }
        );
    }
}
