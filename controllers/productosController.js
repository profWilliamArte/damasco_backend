import pool from '../config/db.js';

export const getAllProductos = async (req, res, next) => {
    try {
        const { idcategoria, idsubcategoria, idmarca, min_precio, max_precio, search, page, limit } = req.query;

        // Paginación
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 12;
        const offset = (pageNum - 1) * limitNum;

        // Construir clausula WHERE
        let whereClause = ' WHERE 1=1';
        const params = [];
        
        if (idcategoria) { whereClause += ' AND p.idcategoria = ?'; params.push(idcategoria); }
        if (idsubcategoria) { whereClause += ' AND p.idsubcategoria = ?'; params.push(idsubcategoria); }
        if (idmarca) { whereClause += ' AND p.idmarca = ?'; params.push(idmarca); }
        if (min_precio) { whereClause += ' AND p.precio >= ?'; params.push(min_precio); }
        if (max_precio) { whereClause += ' AND p.precio <= ?'; params.push(max_precio); }
        if (search) { whereClause += ' AND p.nombre LIKE ?'; params.push(`%${search}%`); }

        // Consulta 1: Contar total de productos (para calcular páginas)
        const countSql = `SELECT COUNT(*) as total FROM productos p ${whereClause}`;
        const [countResult] = await pool.query(countSql, params);
        const totalItems = countResult[0].total;
        const totalPages = Math.ceil(totalItems / limitNum);

        // Consulta 2: Obtener productos paginados
        const sql = `
        SELECT p.*, c.nombre AS categoria,
               s.nombre AS subcategoria, m.nombre AS marca,
               e.nombre AS estatus
        FROM productos p
        JOIN categorias c ON p.idcategoria = c.id
        LEFT JOIN subcategorias s ON p.idsubcategoria = s.id
        LEFT JOIN marcas m ON p.idmarca = m.id
        JOIN estatus e ON p.idestatus = e.id
        ${whereClause}
        ORDER BY p.nombre ASC
        LIMIT ? OFFSET ?`;

        const queryParams = [...params, limitNum, offset];
        const [rows] = await pool.query(sql, queryParams);

        // Devolver arreglo original y metadatos
        res.json({
            data: rows,
            totalPages,
            currentPage: pageNum,
            totalItems
        });
    } catch (error) {
        next(error);
    }
};

export const getProductoById = async (req, res, next) => {
    try {
        const [rows] = await pool.query(
            `SELECT p.*, c.nombre AS categoria,
                    s.nombre AS subcategoria, m.nombre AS marca,
                    e.nombre AS estatus
             FROM productos p
             JOIN categorias c ON p.idcategoria = c.id
             LEFT JOIN subcategorias s ON p.idsubcategoria = s.id
             LEFT JOIN marcas m ON p.idmarca = m.id
             JOIN estatus e ON p.idestatus = e.id
             WHERE p.id = ?`,
            [req.params.id]
        );
        if (!rows[0]) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json(rows[0]);
    } catch (error) {
        next(error);
    }
};

export const createProducto = async (req, res, next) => {
    try {
        const { nombre, idcategoria, idsubcategoria, idmarca, idestatus, tipo, estrellas, precio, preciofull, stock, imagen } = req.body;
        if (!nombre || !idcategoria || precio == null) {
            return res.status(400).json({ error: 'Faltan campos obligatorios: nombre, idcategoria, precio' });
        }
        const [existente] = await pool.query('SELECT id FROM productos WHERE nombre = ?', [nombre]);
        if (existente.length > 0) {
            return res.status(409).json({ error: 'Ya existe un producto con ese nombre' });
        }
        const [result] = await pool.query(
            `INSERT INTO productos (nombre, idcategoria, idsubcategoria, idmarca, idestatus, tipo, estrellas, precio, preciofull, stock, imagen)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [nombre, idcategoria, idsubcategoria || null, idmarca || null, idestatus || 1, tipo || null, estrellas || 0, precio, preciofull || precio, stock || 0, imagen || null]
        );
        res.status(201).json({ id: result.insertId, nombre, idcategoria, precio });
    } catch (error) {
        next(error);
    }
};

export const updateProducto = async (req, res, next) => {
    try {
        const { nombre, idcategoria, idsubcategoria, idmarca, idestatus, tipo, estrellas, precio, preciofull, stock, imagen } = req.body;
        const [existente] = await pool.query('SELECT id FROM productos WHERE nombre = ? AND id != ?', [nombre, req.params.id]);
        if (existente.length > 0) {
            return res.status(409).json({ error: 'Ya existe otro producto con ese nombre' });
        }
        const [result] = await pool.query(
            `UPDATE productos SET nombre=?, idcategoria=?, idsubcategoria=?, idmarca=?, idestatus=?, tipo=?, estrellas=?, precio=?, preciofull=?, stock=?, imagen=?
             WHERE id=?`,
            [nombre, idcategoria, idsubcategoria, idmarca, idestatus, tipo, estrellas, precio, preciofull, stock, imagen, req.params.id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json({ mensaje: 'Producto actualizado' });
    } catch (error) {
        next(error);
    }
};

export const deleteProducto = async (req, res, next) => {
    try {
        const [result] = await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json({ mensaje: 'Producto eliminado' });
    } catch (error) {
        next(error);
    }
};
