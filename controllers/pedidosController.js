import pool from '../config/db.js';

export const getAllPedidos = async (req, res, next) => {
    try {
        const [rows] = await pool.query('SELECT * FROM pedidos ORDER BY fecha_pedido DESC');
        res.json(rows);
    } catch (error) {
        next(error);
    }
};

export const getPedidoById = async (req, res, next) => {
    try {
        const pedidoId = req.params.id;
        
        const [pedido] = await pool.query('SELECT * FROM pedidos WHERE id = ?', [pedidoId]);
        if (pedido.length === 0) {
            return res.status(404).json({ error: 'Pedido no encontrado' });
        }

        const [items] = await pool.query(
            `SELECT i.*, p.nombre as producto_nombre 
             FROM items_pedido i 
             LEFT JOIN productos p ON i.producto_id = p.id 
             WHERE i.pedido_id = ?`,
            [pedidoId]
        );

        res.json({
            ...pedido[0],
            items: items
        });

    } catch (error) {
        next(error);
    }
};

export const procesarPedido = async (req, res, next) => {
    // ==========================================
    // 1. MANEJO DE USUARIO (Opción Didáctica)
    // ==========================================
    // Como estamos en una fase previa a crear el sistema de Login completo,
    // usaremos un usuario fijo (ID 4) que sabemos que existe en la tabla usuarios.
    const USUARIO_ID_SIMULADO = 4;

    const { total, direccion_envio, metodo_pago, numero_referencia, carrito } = req.body;
    
    // Validación básica: No podemos procesar un pedido vacío
    if (!carrito || carrito.length === 0) {
        return res.status(400).json({ error: 'El carrito está vacío' });
    }

    // ==========================================
    // 2. PREPARACIÓN DE LA TRANSACCIÓN
    // ==========================================
    // En lugar de usar pool.query directamente, pedimos una "conexión individual".
    // Esto es vital para las Transacciones SQL, ya que todas las consultas 
    // de la transacción deben ocurrir en el mismo "hilo" o conexión.
    const connection = await pool.getConnection();

    try {
        // INICIO DE LA TRANSACCIÓN: "Empieza a anotar, pero no guardes nada definitivo aún"
        await connection.beginTransaction();

        // ==========================================
        // 3. INSERTAR LA CABECERA (Tabla `pedidos`)
        // ==========================================
        const [resultadoPedido] = await connection.query(
            `INSERT INTO pedidos (usuario_id, fecha_pedido, total, estado, direccion_envio, metodo_pago, numero_referencia, tasa_dolar_usada)
             VALUES (?, NOW(), ?, 'pagado', ?, ?, ?, ?)`,
            [
                USUARIO_ID_SIMULADO, 
                total, 
                direccion_envio || 'Retiro en Tienda', 
                metodo_pago || 'transferencia', 
                numero_referencia || null,
                req.body.tasa_dolar_usada || null
            ]
        );
        
        // MySQL nos devuelve el ID autoincremental que acaba de generar para este pedido
        const nuevoPedidoId = resultadoPedido.insertId;

        // ==========================================
        // 4. INSERTAR LOS DETALLES (Tabla `items_pedido`)
        // ==========================================
        // Recorremos el arreglo del carrito que nos envió el frontend.
        for (const item of carrito) {
            await connection.query(
                `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_unitario)
                 VALUES (?, ?, ?, ?)`,
                [nuevoPedidoId, item.id, item.cantidad, item.precio]
            );
        }

        // ==========================================
        // 5. CONFIRMACIÓN (COMMIT)
        // ==========================================
        // Si el código llegó hasta aquí sin dar errores, significa que tanto el pedido 
        // como TODOS sus ítems se insertaron en memoria correctamente.
        // ¡Ahora sí le decimos a MySQL que guarde todo definitivamente en el disco!
        await connection.commit();

        res.status(201).json({
            mensaje: 'Pedido procesado exitosamente',
            pedido_id: nuevoPedidoId
        });

    } catch (error) {
        // ==========================================
        // 6. MANEJO DE ERRORES (ROLLBACK)
        // ==========================================
        // Si ALGO falló (ej. se cayó la red justo antes de insertar el ítem 3),
        // le decimos a MySQL: "Olvida todo lo que hicimos en esta transacción".
        // Así evitamos tener un "Pedido fantasma" sin productos asociados.
        await connection.rollback();
        next(error); // Pasamos el error al middleware global de Express
    } finally {
        // SIEMPRE debemos liberar la conexión individual para devolverla a la piscina (pool)
        // y que otros clientes puedan usarla.
        connection.release();
    }
};
