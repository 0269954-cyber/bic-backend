import jwt from 'jsonwebtoken';
import Empleado from '../models/empleados.js';

const verificarToken = async (req, res, next) => {
    const autorizacion = req.headers.authorization;
    if (!autorizacion || !autorizacion.startsWith('Bearer ')) {
        return res.status(401).json({ mensaje: 'Token requerido' });
    }
    try {
        const datos = jwt.verify(autorizacion.slice(7), process.env.JWT_SECRET);
        const empleado = await Empleado.findById(datos.id);
        if (!empleado) return res.status(401).json({ mensaje: 'Usuario no disponible' });
        req.usuario = {
            id: String(empleado._id),
            numeroEmpleado: empleado.numeroEmpleado,
            rol: empleado.rol,
            turno: empleado.turno,
            nombre: empleado.nombre,
            apellido: empleado.apellido
        };
        next();
    } catch (error) {
        res.status(401).json({ mensaje: 'Token inválido o vencido' });
    }
};

export default verificarToken;
