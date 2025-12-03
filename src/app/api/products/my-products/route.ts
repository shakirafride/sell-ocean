import { NextResponse } from 'next/server';
import pool from '../../../../config/db.js';


export async function GET(request) {
    try {
        const result = await pool.query('SELECT * FROM products');
        return NextResponse.json({ products: result.rows });
    } catch (error) {
        console.error('Error fetching products:', error);
        return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
    }
}




