import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

import categoriasRouter from './routes/categorias.js';
import estatusRouter from './routes/estatus.js';
import productosRouter from './routes/productos.js';
import marcasRouter from './routes/marcas.js';
import subcategoriasRouter from './routes/subcategorias.js';
import pedidosRouter from './routes/pedidos.js';
import usuariosRouter from './routes/usuarios.js';
import carritosRouter from './routes/carritos.js';
import dolarRouter from './routes/dolar.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares - ¡ORDEN IMPORTANTE!
app.use(cors());

app.use(express.json());

// Servir archivos estáticos (imágenes de la carpeta public)
app.use('/public', express.static(path.join(__dirname, 'public')));

app.use('/api/categorias', categoriasRouter);
app.use('/api/estatus', estatusRouter);
app.use('/api/productos', productosRouter);
app.use('/api/marcas', marcasRouter);
app.use('/api/subcategorias', subcategoriasRouter);
app.use('/api/pedidos', pedidosRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/carritos', carritosRouter);
app.use('/api/dolar', dolarRouter);

app.get('/', (req, res) => {
    res.json({ mensaje: 'API Damasco funcionando 🚀' });
});

app.use((err, req, res, next) => {
    console.error('Error no capturado:', err);
    res.status(500).json({ error: 'Ocurrió un error en el servidor.' });
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
