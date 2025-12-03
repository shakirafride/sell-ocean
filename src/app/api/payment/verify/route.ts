import { NextRequest, NextResponse } from 'next/server';
import paypal from '@paypal/checkout-server-sdk';
import { paypalClient } from '@/lib/paypal';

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

        // Get order details from PayPal
        const requestGet = new paypal.orders.OrdersGetRequest(orderId);
        const order = await paypalClient().execute(requestGet);

        return NextResponse.json({
            success: true,
            order: {
                id: order.result.id,
                status: order.result.status,
                amount: order.result.purchase_units[0].amount.value,
                currency: order.result.purchase_units[0].amount.currency_code,
                payer: order.result.payer
            }
        });

    } catch (error) {
        console.error('Verify order error:', error);
        return NextResponse.json(
            { error: 'Failed to verify order' },
            { status: 500 }
        );
    }
}

