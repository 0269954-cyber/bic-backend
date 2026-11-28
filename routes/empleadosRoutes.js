import express from 'express';
import bcrypt from 'bcryptjs';
import Empleado from '../models/empleados.js';
import verificarToken from '../middleware/auth.js';
import soloAdministrador from '../middleware/roles.js';

const router = express.Router();
router.use(verificarToken, soloAdministrador);

const roles = ['Operador', 'Administrador'];
const turnos = ['Matutino', 'Vespertino', 'Nocturno'];

router.get('/', async (req, res) => {
    try {
        res.json(await Empleado.find().select('-contrasena').sort({ numeroEmpleado: 1 }));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener empleados' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { numeroEmpleado, nombre, apellido, turno, rol, contrasena } = req.body;
        if (!Number.isInteger(Number(numeroEmpleado)) || Number(numeroEmpleado) < 1 || !nombre?.trim() || !apellido?.trim() || !turnos.includes(turno) || !roles.includes(rol) || typeof contrasena !== 'string' || contrasena.length < 8) {
            return res.status(400).json({ mensaje: 'Datos inválidos. La contraseña debe tener mínimo 8 caracteres.' });
        }
        const empleado = await Empleado.create({
            numeroEmpleado: Number(numeroEmpleado), nombre: nombre.trim(), apellido: apellido.trim(), turno, rol,
            contrasena: await bcrypt.hash(contrasena, 10)
        });
        res.status(201).json({ _id: empleado._id, numeroEmpleado: empleado.numeroEmpleado, nombre: empleado.nombre, apellido: empleado.apellido, turno: empleado.turno, rol: empleado.rol });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ mensaje: 'El número de empleado ya existe' });
        console.error(error);
        res.status(500).json({ mensaje: 'Error al agregar empleado' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const empleado = await Empleado.findById(req.params.id);
        if (!empleado) return res.status(404).json({ mensaje: 'Empleado no encontrado' });
        const { numeroEmpleado, nombre, apellido, turno, rol, contrasena } = req.body;
        if (!Number.isInteger(Number(numeroEmpleado)) || Number(numeroEmpleado) < 1 || !nombre?.trim() || !apellido?.trim() || !turnos.includes(turno) || !roles.includes(rol)) {
            return res.status(400).json({ mensaje: 'Datos de empleado inválidos' });
        }
        if (contrasena && (typeof contrasena !== 'string' || contrasena.length < 8)) return res.status(400).json({ mensaje: 'La contraseña debe tener mínimo 8 caracteres' });
        if (empleado._id.toString() === req.usuario.id && rol !== 'Administrador') return res.status(400).json({ mensaje: 'No puedes quitarte tu propio rol de Administrador' });
        empleado.numeroEmpleado = Number(numeroEmpleado);
        empleado.nombre = nombre.trim();
        empleado.apellido = apellido.trim();
        empleado.turno = turno;
        empleado.rol = rol;
        if (contrasena) empleado.contrasena = await bcrypt.hash(contrasena, 10);
        await empleado.save();
        res.json({ _id: empleado._id, numeroEmpleado: empleado.numeroEmpleado, nombre: empleado.nombre, apellido: empleado.apellido, turno: empleado.turno, rol: empleado.rol });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ mensaje: 'El número de empleado ya existe' });
        console.error(error);
        res.status(500).json({ mensaje: 'Error al editar empleado' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        if (req.params.id === req.usuario.id) return res.status(400).json({ mensaje: 'No puedes eliminar tu propia cuenta' });
        const empleado = await Empleado.findByIdAndDelete(req.params.id);
        if (!empleado) return res.status(404).json({ mensaje: 'Empleado no encontrado' });
        res.json({ mensaje: 'Empleado eliminado' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al eliminar empleado' });
    }
});

export default router;
