import express from 'express';
import Producto from '../models/productos.js';
import verificarToken from '../middleware/auth.js';

const router = express.Router();
router.get('/', verificarToken, async (req, res) => {
    try {
        res.json(await Producto.find().sort({ nombre: 1 }));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener productos' });
    }
});
export default router;
