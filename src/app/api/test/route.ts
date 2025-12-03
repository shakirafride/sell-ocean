import { NextResponse } from 'next/server';
import pool from '../../../../config/db.js';
///simple next get test hello world api nextResponse

export async function GET(request) {
    //testing db
    pool.query('SELECT NOW()', (err, res) => {
        if (err) {
            console.error('Error executing query', err.stack);
        } else {
            console.log('Database connected:', res.rows[0]);
        }
    });
    return NextResponse.json({ message: 'Hello, World!' });
}
