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
        const { orderId, userId, productId } = body;

        if (!orderId || !userId || !productId) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        const accessToken = await getPayPalAccessToken();

        // Capture the payment
        const captureResponse = await fetch(
            `${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`,
                },
            }
        );

        if (!captureResponse.ok) {
            const error = await captureResponse.json();
            console.error('PayPal capture error:', error);
            return NextResponse.json(
                { error: 'Failed to capture payment', details: error },
                { status: 500 }
            );
        }

        const captureData = await captureResponse.json();

        if (captureData.status !== 'COMPLETED') {
            return NextResponse.json(
                { error: 'Payment not completed', status: captureData.status },
                { status: 400 }
            );
        }

        // Get payment details
        const purchaseUnit = captureData.purchase_units[0];
        const capture = purchaseUnit.payments.captures[0];
        const amount = capture.amount.value;
        const payerId = captureData.payer.payer_id;

        // Save to database
        await pool.query(
            `INSERT INTO user_payments 
             (user_id, product_id, paypal_order_id, paypal_payer_id, amount, currency, payment_status)
             VALUES ($1, $2, $3, $4, $5, $6, 'completed')`,
            [userId, productId, orderId, payerId, amount, 'USD']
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

        const product = productResult.rows[0];

        return NextResponse.json({
            success: true,
            message: 'Payment completed successfully',
            fileUrl: product.file_url,
            productTitle: product.title,
        });

    } catch (error: any) {
        console.error('Capture product order error:', error);
        return NextResponse.json(
            { error: 'Failed to process payment', details: error.message },
            { status: 500 }
        );
    }
}
