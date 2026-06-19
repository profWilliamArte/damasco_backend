import pool from './config/db.js';
async function test() {
    const [rows] = await pool.query(`
            SELECT c.*, u.nombre as usuario_nombre, u.email as usuario_email,
                   COALESCE(SUM(ic.cantidad), 0) as total_productos,
                   COALESCE(SUM(ic.cantidad * p.precio), 0) as total_dolares
            FROM carritos c
            JOIN usuarios u ON c.usuario_id = u.id
            LEFT JOIN items_carrito ic ON c.id = ic.carrito_id
            LEFT JOIN productos p ON ic.producto_id = p.id
            GROUP BY c.id
            ORDER BY c.created_at DESC
    `);
    console.log(rows);
    process.exit();
}
test();
