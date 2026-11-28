import mongoose from 'mongoose';

const empleadoSchema = mongoose.Schema({
    numeroEmpleado: { type: Number, required: true, unique: true },
    nombre: { type: String, required: true, trim: true },
    apellido: { type: String, required: true, trim: true },
    turno: { type: String, required: true, enum: ['Matutino', 'Vespertino', 'Nocturno'] },
    contrasena: { type: String, required: true, select: false },
    rol: { type: String, required: true, enum: ['Operador', 'Administrador'] }
});

const Empleado = mongoose.model('Empleado', empleadoSchema, 'empleados');
export default Empleado;
