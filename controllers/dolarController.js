import pool from '../config/db.js';

export const getLatestDolar = async (req, res, next) => {
    try {
        // Obtener el registro más reciente del dólar
        const [rows] = await pool.query(
            'SELECT * FROM dolar ORDER BY id DESC LIMIT 1'
        );
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'No se encontró la tasa del dólar' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        next(error);
    }
};
