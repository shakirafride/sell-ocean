import { NextRequest, NextResponse } from 'next/server';
import paypal from '@paypal/checkout-server-sdk';
import { paypalClient } from '@/lib/paypal';
import pool from '../../../../../config/db.js';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { orderId } = body;

        if (!orderId) {
            return NextResponse.json(
                { error: 'Order ID is required' },
                { status: 400 }
            );
        }

        // Capture the order
        const requestCapture = new paypal.orders.OrdersCaptureRequest(orderId);
        requestCapture.requestBody({});

        const capture = await paypalClient().execute(requestCapture);

        // Update payment status in database
        const updateResult = await pool.query(
            `UPDATE user_payments 
             SET payment_status = $1, 
                 paypal_payer_id = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE paypal_order_id = $3
             RETURNING user_id, product_id`,
            ['completed', capture.result.payer.payer_id, orderId]
        );

        if (updateResult.rows.length > 0) {
            const { user_id, product_id } = updateResult.rows[0];
            
            // Grant download access
            await pool.query(
                `INSERT INTO downloads (user_id, product_id, expires_at)
                 VALUES ($1, $2, NOW() + INTERVAL '365 days')
                 ON CONFLICT DO NOTHING`,
                [user_id, product_id]
            );
        }

        return NextResponse.json({
            success: true,
            captureId: capture.result.id,
            status: capture.result.status
        });

    } catch (error) {
        console.error('PayPal capture error:', error);
        return NextResponse.json(
            { error: 'Failed to capture payment' },
            { status: 500 }
        );
    }
}
