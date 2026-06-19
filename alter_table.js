import pool from './config/db.js';

async function alterTable() {
    try {
        await pool.query('ALTER TABLE pedidos ADD COLUMN numero_referencia VARCHAR(100) NULL AFTER metodo_pago;');
        console.log('¡Columna numero_referencia añadida con éxito a la tabla pedidos!');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('La columna numero_referencia ya existe en la tabla pedidos.');
        } else {
            console.error('Error alterando la tabla:', error);
        }
    } finally {
        process.exit();
    }
}

alterTable();
