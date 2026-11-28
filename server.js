import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import conectionMongo from './config/db.js';
import productosRoutes from './routes/productosRoutes.js';
import pedidosRoutes from './routes/pedidosRoutes.js';
import empleadosRoutes from './routes/empleadosRoutes.js';
import etiquetasRoutes from './routes/etiquetasRoutes.js';
import reportesRoutes from './routes/reportesRoutes.js';
import authRoutes from './routes/authRoutes.js';

dotenv.config();

if (!process.env.MONGO || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('Configura MONGO y JWT_SECRET (mínimo 32 caracteres) en bic-backend/.env');
    process.exit(1);
}

await conectionMongo();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => res.send('Servidor BIC funcionando'));
app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/empleados', empleadosRoutes);
app.use('/api/etiquetas', etiquetasRoutes);
app.use('/api/reportes', reportesRoutes);

app.use((req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));
app.use((error, req, res, next) => {
    console.error(error);
    res.status(error.status || 500).json({ mensaje: error.message || 'Error del servidor' });
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
