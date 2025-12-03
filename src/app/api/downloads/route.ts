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



export async function POST(request) {
try {
    const { user_id, product_id } = await request.json();
    const result = await pool.query(
        'INSERT INTO downloads (user_id, product_id) VALUES ($1, $2) RETURNING *',
        [user_id, product_id]
    );
    return NextResponse.json({ download: result.rows[0],success:true }, { status: 201 });

} catch (error) {
    console.error('Error creating download record:', error);
    return NextResponse.json({ message: 'Failed to create download record', success: false

     }, { status: 500 });
    
}

}