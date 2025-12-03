import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const userId = searchParams.get('userId');
        const productId = searchParams.get('productId');

        if (!userId || !productId) {
            return NextResponse.json(
                { error: 'Missing userId or productId' },
                { status: 400 }
            );
        }

        // Check if user has completed payment for this product
        const result = await pool.query(
            `SELECT * FROM user_payments 
             WHERE user_id = $1 AND product_id = $2 AND payment_status = 'completed'
             ORDER BY created_at DESC
             LIMIT 1`,
            [userId, productId]
        );

        return NextResponse.json({ 
            hasPaid: result.rows.length > 0,
            payment: result.rows[0] || null
        });

    } catch (error) {
        console.error('Check payment error:', error);
        return NextResponse.json(
            { error: 'Failed to check payment status' },
            { status: 500 }
        );
    }
}
