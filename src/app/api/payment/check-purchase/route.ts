import { NextRequest, NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const userId = searchParams.get('userId');
        const productId = searchParams.get('productId');

        if (!userId || !productId) {
            return NextResponse.json(
                { error: 'User ID and Product ID are required' },
                { status: 400 }
            );
        }

        // Check if user has purchased this product
        const result = await pool.query(
            `SELECT id FROM user_payments 
             WHERE user_id = $1 
             AND product_id = $2 
             AND payment_status = 'completed'
             LIMIT 1`,
            [userId, productId]
        );

        return NextResponse.json({
            hasPurchased: result.rows.length > 0,
        });

    } catch (error) {
        console.error('Check purchase error:', error);
        return NextResponse.json(
            { error: 'Failed to check purchase' },
            { status: 500 }
        );
    }
}
