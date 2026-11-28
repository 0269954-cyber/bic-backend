
import express from 'express';
import Etiqueta from '../models/etiquetas.js';
import Pedido from '../models/pedidos.js';
import verificarToken from '../middleware/auth.js';
import { soloOperador } from '../middleware/roles.js';
import enviarExcel from '../utils/exportarExcel.js';

const router = express.Router();
router.use(verificarToken, soloOperador);

// Consultar etiquetas del empleado y su turno, con filtro opcional por fecha.
const datosDelTurno = async req => {
    const filtro = {
        eliminada: false,
        empleadoNumero: req.usuario.numeroEmpleado,
        turno: req.usuario.turno
    };

    if (req.query.fecha !== undefined) {
        const fecha = req.query.fecha;

        if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            const error = new Error('Fecha inválida');
            error.status = 400;
            throw error;
        }

        const inicio = new Date(fecha + 'T00:00:00-06:00');

        if (isNaN(inicio.getTime()) ||
            inicio.toLocaleDateString('en-CA', {
                timeZone: 'America/Mexico_City',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }) !== fecha) {
            const error = new Error('Fecha inválida');
            error.status = 400;
            throw error;
        }

        const fin = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);

        filtro.fecha = { $gte: inicio, $lt: fin };
    }

    const etiquetas = await Etiqueta.find(filtro).sort({ fecha: -1 }).lean();

    const numeros = [...new Set(etiquetas.map(e => e.pedido))];

    const pedidos = await Pedido.find({
        numeroPedido: { $in: numeros }
    }).select('numeroPedido porcentajeAvance estatus').lean();

    return { etiquetas, pedidos };
};

router.get('/turno', async (req, res) => {
    try {
        res.json(await datosDelTurno(req));
    } catch (error) {
        res.status(error.status || 500).json({
            mensaje: error.status === 400 ? error.message : 'Error al consultar reporte'
        });
    }
});

router.get('/turno/excel', async (req, res) => {
    try {
        const { etiquetas, pedidos } = await datosDelTurno(req);
        const avance = new Map(
            pedidos.map(p => [p.numeroPedido, p.porcentajeAvance])
        );

        const columnas = [
            { clave: 'pedido', titulo: 'Pedido' },
            { clave: 'cliente', titulo: 'Cliente' },
            { clave: 'producto', titulo: 'Producto' },
            { clave: 'caja', titulo: 'Caja' },
            { clave: 'piezas', titulo: 'Piezas' },
            { clave: 'fecha', titulo: 'Fecha' },
            { clave: 'avance', titulo: 'Avance pedido (%)' }
        ];

        const datos = etiquetas.map(e => ({
            ...e,
            fecha: new Date(e.fecha).toLocaleString('es-MX', {
                timeZone: 'America/Mexico_City'
            }),
            avance: avance.get(e.pedido) ?? 0
        }));

        await enviarExcel(res, 'reporte_turno_BIC.xlsx', columnas, datos);
    } catch (error) {
        console.error(error);
        if (res.headersSent) return;
        res.status(error.status || 500).json({
            mensaje: error.status === 400 ? error.message : 'Error al exportar reporte'
        });
    }
});

export default router;
