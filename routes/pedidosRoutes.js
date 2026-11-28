import express from 'express';
import multer from 'multer';
import Pedido from '../models/pedidos.js';
import Producto from '../models/productos.js';
import Etiqueta from '../models/etiquetas.js';
import verificarToken from '../middleware/auth.js';
import soloAdministrador from '../middleware/roles.js';
import importarPedidos from '../utils/importarPedidos.js';
import { calcularCajas } from '../utils/calcularCajas.js';

const router = express.Router();
const cargar = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
router.use(verificarToken, soloAdministrador);

router.get('/', async (req, res) => {
    try {
        res.json(await Pedido.find().sort({ fecha: -1 }));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener pedidos' });
    }
});

router.post('/importar', cargar.single('archivo'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ mensaje: 'Selecciona un archivo Excel o CSV' });
        const datos = await importarPedidos(req.file);
        if (!datos.length) return res.status(400).json({ mensaje: 'No se encontraron pedidos' });
        const pedidos = datos.map(pedido => ({ ...pedido, numeroCajas: calcularCajas(pedido.cantidad), estatus: 'no iniciado', porcentajeAvance: 0 }));
        const existentes = await Pedido.find({ numeroPedido: { $in: pedidos.map(p => p.numeroPedido) } });
        if (existentes.length) return res.status(409).json({ mensaje: `Ya existe el pedido ${existentes[0].numeroPedido}. No se importó el archivo.` });
        await Pedido.insertMany(pedidos, { ordered: true });
        const productos = [...new Set(datos.map(p => p.producto))];
        await Promise.all(productos.map(nombre => Producto.updateOne({ nombre }, { $setOnInsert: { nombre } }, { upsert: true })));
        res.status(201).json({ mensaje: `${pedidos.length} pedidos importados`, cantidad: pedidos.length });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ mensaje: 'Hay pedidos duplicados. Revisa la importación.' });
        console.error(error);
        res.status(error.status || 500).json({ mensaje: error.status ? error.message : 'Error al importar pedidos' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const pedido = await Pedido.findById(req.params.id);
        if (!pedido) return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        if (pedido.estatus !== 'no iniciado') return res.status(400).json({ mensaje: 'Solo se puede eliminar un pedido no iniciado' });
        if (await Etiqueta.exists({ pedido: pedido.numeroPedido })) return res.status(400).json({ mensaje: 'El pedido tiene etiquetas registradas' });
        await pedido.deleteOne();
        res.json({ mensaje: 'Pedido eliminado' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al eliminar pedido' });
    }
});

export default router;
