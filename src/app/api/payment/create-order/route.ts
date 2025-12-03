import { NextRequest, NextResponse } from 'next/server';
import paypal from '@paypal/checkout-server-sdk';
import { paypalClient } from '@/lib/paypal';
import pool from '../../../../../config/db.js';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { productId, userId } = body;

        if (!productId || !userId) {
            return NextResponse.json(
                { error: 'Product ID and User ID are required' },
                { status: 400 }
            );
        }

        // Get product details from database
        const productResult = await pool.query(
            'SELECT id, title, price FROM products WHERE id = $1',
            [productId]
        );

        if (productResult.rows.length === 0) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            );
        }

        const product = productResult.rows[0];

        // Create PayPal order request
        const requestOrder = new paypal.orders.OrdersCreateRequest();
        requestOrder.prefer('return=representation');
        requestOrder.requestBody({
            intent: 'CAPTURE',
            purchase_units: [{
                amount: {
                    currency_code: 'USD',
                    value: product.price.toString()
                },
                description: product.title,
                custom_id: `${userId}:${productId}` // Store user and product info
            }],
            application_context: {
                brand_name: 'Sell Ocean',
                landing_page: 'NO_PREFERENCE',
                user_action: 'PAY_NOW',
                return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/payment/success`,
                cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/payment/cancel`
            }
        });

        const order = await paypalClient().execute(requestOrder);

        // Save pending payment record
        await pool.query(
            `INSERT INTO user_payments (user_id, product_id, paypal_order_id, amount, payment_status)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (paypal_order_id) DO NOTHING`,
            [userId, productId, order.result.id, product.price, 'pending']
        );

        return NextResponse.json({
            orderId: order.result.id,
            status: order.result.status
        });

    } catch (error) {
        console.error('PayPal order creation error:', error);
        return NextResponse.json(
            { error: 'Failed to create PayPal order' },
            { status: 500 }
        );
    }
}
