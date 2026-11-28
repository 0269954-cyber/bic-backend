import express from 'express';
import mongoose from 'mongoose';
import Pedido from '../models/pedidos.js';
import Etiqueta from '../models/etiquetas.js';
import verificarToken from '../middleware/auth.js';
import { soloOperador } from '../middleware/roles.js';
import enviarExcel from '../utils/exportarExcel.js';
import generarEtiquetaPDF from '../utils/generarEtiquetaPDF.js';
import { calcularCajas, calcularPiezasDeCaja } from '../utils/calcularCajas.js';

const router = express.Router();
router.use(verificarToken);

const esAdmin = req => req.usuario.rol === 'Administrador';
const propias = req => ({ empleadoNumero: req.usuario.numeroEmpleado, turno: req.usuario.turno });
const puedeVer = (req, etiqueta) => esAdmin(req) || (etiqueta.empleadoNumero === req.usuario.numeroEmpleado && etiqueta.turno === req.usuario.turno);

const actualizarAvance = async (numeroPedido) => {
    const pedido = await Pedido.findOne({ numeroPedido });
    if (!pedido) return;
    const activas = await Etiqueta.find({ pedido: numeroPedido, eliminada: false });
    const piezas = activas.reduce((total, etiqueta) => total + etiqueta.piezas, 0);
    pedido.porcentajeAvance = Math.min(100, Math.round(piezas / pedido.cantidad * 10000) / 100);
    pedido.estatus = piezas >= pedido.cantidad ? 'terminado' : piezas > 0 ? 'progreso' : 'no iniciado';
    await pedido.save();
};

const siguienteCaja = (pedido, activas) => {
    const ocupadas = new Set(activas.map(e => e.caja));
    for (let numero = 1; numero <= calcularCajas(pedido.cantidad); numero++) {
        if (!ocupadas.has(numero)) return numero;
    }
    return null;
};

// Un operador selecciona cliente -> pedido -> producto sin poder entrar al módulo administrativo.
router.get('/opciones', soloOperador, async (req, res) => {
    try {
        const pedidos = await Pedido.find({ estatus: { $ne: 'terminado' } }).select('numeroPedido cliente producto cantidad numeroCajas porcentajeAvance estatus').sort({ numeroPedido: 1 });
        res.json(pedidos);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al consultar pedidos disponibles' });
    }
});

router.get('/preview', soloOperador, async (req, res) => {
    try {
        const pedido = await Pedido.findOne({ numeroPedido: String(req.query.pedido || '') });
        if (!pedido) return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        const activas = await Etiqueta.find({ pedido: pedido.numeroPedido, eliminada: false });
        const caja = siguienteCaja(pedido, activas);
        if (!caja) return res.status(409).json({ mensaje: 'El pedido ya tiene todas sus etiquetas' });
        res.json({ pedido: pedido.numeroPedido, cliente: pedido.cliente, producto: pedido.producto, caja, piezas: calcularPiezasDeCaja(pedido.cantidad, caja), fecha: new Date() });
    } catch (error) {
        res.status(error.status || 500).json({ mensaje: error.status ? error.message : 'Error al preparar etiqueta' });
    }
});

router.get('/preview/pdf', soloOperador, async (req, res) => {
    try {
        const pedido = await Pedido.findOne({ numeroPedido: String(req.query.pedido || '') });
        if (!pedido) return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        const activas = await Etiqueta.find({ pedido: pedido.numeroPedido, eliminada: false });
        const caja = siguienteCaja(pedido, activas);
        if (!caja) return res.status(409).json({ mensaje: 'Pedido terminado' });
        const pdf = await generarEtiquetaPDF({ pedido: pedido.numeroPedido, cliente: pedido.cliente, producto: pedido.producto, caja, piezas: calcularPiezasDeCaja(pedido.cantidad, caja), fecha: new Date() });
        res.type('pdf').send(pdf);
    } catch (error) {
        res.status(error.status || 500).json({ mensaje: error.status ? error.message : 'Error al generar PDF de vista previa' });
    }
});

router.get('/', async (req, res) => {
    try {
        const filtro = esAdmin(req) ? { eliminada: false } : { eliminada: false, ...propias(req) };
        res.json(await Etiqueta.find(filtro).sort({ fecha: -1 }));
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al consultar etiquetas' });
    }
});

router.get('/exportar/excel', async (req, res) => {
    if (!esAdmin(req)) return res.status(403).json({ mensaje: 'Acceso denegado' });
    try {
        const etiquetas = await Etiqueta.find({ eliminada: false }).lean();
        const columnas = ['_id', 'pedido', 'cliente', 'producto', 'caja', 'piezas', 'fecha'].map(clave => ({ clave, titulo: clave }));
        await enviarExcel(res, 'etiquetas_BIC.xlsx', columnas, etiquetas.map(e => ({ ...e, _id: String(e._id), fecha: new Date(e.fecha).toLocaleString('es-MX') })));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al exportar etiquetas' });
    }
});

router.post('/', soloOperador, async (req, res) => {
    try {
        const pedido = await Pedido.findOne({ numeroPedido: String(req.body.pedido || '') });
        if (!pedido) return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        const activas = await Etiqueta.find({ pedido: pedido.numeroPedido, eliminada: false });
        const caja = siguienteCaja(pedido, activas);
        if (!caja) return res.status(409).json({ mensaje: 'El pedido ya tiene las etiquetas necesarias' });
        const piezas = calcularPiezasDeCaja(pedido.cantidad, caja);
        const etiqueta = await Etiqueta.create({
            pedido: pedido.numeroPedido, cliente: pedido.cliente, producto: pedido.producto,
            caja, piezas, fecha: new Date(), empleadoNumero: req.usuario.numeroEmpleado, turno: req.usuario.turno,
            historial: [{ accion: 'generar', empleado: req.usuario.numeroEmpleado }]
        });
        await actualizarAvance(pedido.numeroPedido);
        res.status(201).json(etiqueta);
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ mensaje: 'Otro usuario generó esa caja. Actualiza y vuelve a intentar.' });
        console.error(error);
        res.status(error.status || 500).json({ mensaje: error.status ? error.message : 'Error al generar etiqueta' });
    }
});

router.get('/:id/pdf', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
        const etiqueta = await Etiqueta.findById(req.params.id);
        if (!etiqueta || etiqueta.eliminada) return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
        if (!puedeVer(req, etiqueta)) return res.status(403).json({ mensaje: 'Acceso denegado' });
        res.type('pdf').send(await generarEtiquetaPDF(etiqueta));
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al generar PDF' });
    }
});

router.post('/:id/reimprimir', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
        const etiqueta = await Etiqueta.findById(req.params.id);
        if (!etiqueta || etiqueta.eliminada) return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
        if (!puedeVer(req, etiqueta)) return res.status(403).json({ mensaje: 'Acceso denegado' });
        etiqueta.historial.push({ accion: 'reimprimir', empleado: req.usuario.numeroEmpleado });
        await etiqueta.save();
        res.json({ mensaje: 'Reimpresión registrada' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al registrar reimpresión' });
    }
});

// Los Word permiten cambiar pedido/cliente/producto, pero no definen cómo conciliar pedidos distintos.
// Para evitar desajustes de producción, aquí se impide mover etiquetas entre pedidos hasta definir esa regla.

router.put('/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    const nuevoPedido = String(req.body.pedido || '').trim();

    if (!nuevoPedido) {
        return res.status(400).json({ mensaje: 'Selecciona un pedido' });
    }

    const session = await mongoose.startSession();

    try {
        let resultado;

        await session.withTransaction(async () => {
            const etiqueta = await Etiqueta.findById(req.params.id).session(session);

            if (!etiqueta || etiqueta.eliminada) {
                const error = new Error('Etiqueta no encontrada');
                error.status = 404;
                throw error;
            }

            if (!puedeVer(req, etiqueta)) {
                const error = new Error('Acceso denegado');
                error.status = 403;
                throw error;
            }

            if (etiqueta.pedido === nuevoPedido) {
                const error = new Error('Selecciona un pedido diferente');
                error.status = 400;
                throw error;
            }

            const pedidoDestino = await Pedido.findOne({
                numeroPedido: nuevoPedido
            }).session(session);

            if (!pedidoDestino) {
                const error = new Error('Pedido destino no encontrado');
                error.status = 404;
                throw error;
            }

            const activas = await Etiqueta.find({
                pedido: nuevoPedido,
                eliminada: false
            }).session(session);

            const nuevaCaja = siguienteCaja(pedidoDestino, activas);

            if (!nuevaCaja) {
                const error = new Error('El pedido destino ya está completo');
                error.status = 409;
                throw error;
            }

            const pedidoAnterior = etiqueta.pedido;

            etiqueta.pedido = pedidoDestino.numeroPedido;
            etiqueta.cliente = pedidoDestino.cliente;
            etiqueta.producto = pedidoDestino.producto;
            etiqueta.caja = nuevaCaja;
            etiqueta.piezas = calcularPiezasDeCaja(
                pedidoDestino.cantidad,
                nuevaCaja
            );

            etiqueta.historial.push({
                accion: 'editar',
                empleado: req.usuario.numeroEmpleado
            });

            await etiqueta.save({ session });

            for (const numeroPedido of [pedidoAnterior, nuevoPedido]) {
                const pedido = await Pedido.findOne({
                    numeroPedido
                }).session(session);

                const etiquetas = await Etiqueta.find({
                    pedido: numeroPedido,
                    eliminada: false
                }).session(session);

                const piezas = etiquetas.reduce(
                    (total, e) => total + e.piezas, 0
                );

                pedido.porcentajeAvance = Math.min(
                    100,
                    Math.round(piezas / pedido.cantidad * 10000) / 100
                );

                pedido.estatus = piezas >= pedido.cantidad
                    ? 'terminado'
                    : piezas > 0 ? 'progreso' : 'no iniciado';

                await pedido.save({ session });
            }

            resultado = etiqueta.toObject();
        });

        res.json(resultado);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'La caja ya está ocupada. Intenta nuevamente.'
            });
        }

        if (error.status) {
            return res.status(error.status).json({
                mensaje: error.message
            });
        }

        console.error(error);
        res.status(500).json({
            mensaje: 'Error al editar etiqueta'
        });
    } finally {
        await session.endSession();
    }
});


router.delete('/:id', soloOperador, async (req, res) => {
    try {
        const etiqueta = await Etiqueta.findById(req.params.id);
        if (!etiqueta || etiqueta.eliminada) return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
        if (!puedeVer(req, etiqueta)) return res.status(403).json({ mensaje: 'Solo puedes eliminar etiquetas de tu turno y usuario' });
        etiqueta.eliminada = true; // Borrado lógico para conservar quién y cuándo eliminó.
        etiqueta.historial.push({ accion: 'eliminar', empleado: req.usuario.numeroEmpleado });
        await etiqueta.save();
        await actualizarAvance(etiqueta.pedido);
        res.json({ mensaje: 'Etiqueta eliminada' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar etiqueta' });
    }
});

export default router;
