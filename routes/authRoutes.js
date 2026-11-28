import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Empleado from '../models/empleados.js';
import verificarToken from '../middleware/auth.js';

const router = express.Router();

router.post('/login', async (req, res) => {
    try {
        const { numeroEmpleado, contrasena } = req.body;
        if (!numeroEmpleado || typeof contrasena !== 'string' || !contrasena) {
            return res.status(400).json({ mensaje: 'Faltan datos' });
        }
        const empleado = await Empleado.findOne({ numeroEmpleado: Number(numeroEmpleado) }).select('+contrasena');
        if (!empleado || !(await bcrypt.compare(contrasena, empleado.contrasena))) {
            return res.status(401).json({ mensaje: 'Credenciales incorrectas' });
        }
        const token = jwt.sign({ id: empleado._id.toString() }, process.env.JWT_SECRET, { expiresIn: '8h' });
        res.json({
            token,
            empleado: {
                numeroEmpleado: empleado.numeroEmpleado,
                nombre: empleado.nombre,
                apellido: empleado.apellido,
                turno: empleado.turno,
                rol: empleado.rol
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al iniciar sesión' });
    }
});

router.get('/yo', verificarToken, (req, res) => res.json({ empleado: req.usuario }));
export default router;
