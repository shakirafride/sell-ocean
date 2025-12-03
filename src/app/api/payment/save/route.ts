import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId, productId, paypalOrderId, paypalPayerId, amount, paymentStatus } = body;

        if (!userId || !productId || !paypalOrderId) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Insert or update payment record
        const result = await pool.query(
            `INSERT INTO user_payments (user_id, product_id, paypal_order_id, paypal_payer_id, amount, payment_status)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (paypal_order_id) 
             DO UPDATE SET 
                payment_status = EXCLUDED.payment_status,
                paypal_payer_id = EXCLUDED.paypal_payer_id,
                updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [userId, productId, paypalOrderId, paypalPayerId, amount, paymentStatus]
        );

        // If payment is completed, grant download access
        if (paymentStatus === 'completed') {
            await pool.query(
                `INSERT INTO downloads (user_id, product_id, expires_at)
                 VALUES ($1, $2, NOW() + INTERVAL '365 days')
                 ON CONFLICT DO NOTHING`,
                [userId, productId]
            );
        }

        return NextResponse.json({ 
            success: true, 
            payment: result.rows[0] 
        });

    } catch (error) {
        console.error('Save payment error:', error);
        return NextResponse.json(
            { error: 'Failed to save payment' },
            { status: 500 }
        );
    }
}
