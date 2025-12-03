import { NextResponse } from 'next/server';
import pool from '../../../../../config/db.js';
import { getServerSession } from 'next-auth';

export async function POST(request) {
    try {
        const session = await getServerSession();

        if (!session) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        const { productId, status } = await request.json();

        // Validate status
        const validStatuses = ['pending', 'approved', 'rejected'];
        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { error: 'Invalid status. Must be: pending, approved, or rejected' },
                { status: 400 }
            );
        }

        // Update product status
        const result = await pool.query(
            'UPDATE products SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [status, productId]
        );

        if (result.rows.length === 0) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: `Product status updated to ${status}`,
            product: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating product status:', error);
        return NextResponse.json(
            { error: 'Failed to update product status' },
            { status: 500 }
        );
    }
}
