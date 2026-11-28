import mongoose from 'mongoose';

const historialSchema = new mongoose.Schema({
    accion: { type: String, required: true },
    empleado: { type: Number, required: true },
    fecha: { type: Date, default: Date.now }
}, { _id: false });

const etiquetaSchema = mongoose.Schema({
    pedido: { type: String, required: true, trim: true },
    cliente: { type: String, required: true, trim: true },
    producto: { type: String, required: true, trim: true },
    caja: { type: Number, required: true, min: 1, validate: Number.isInteger },
    piezas: { type: Number, required: true, min: 1, validate: Number.isInteger },
    fecha: { type: Date, default: Date.now },
    empleadoNumero: { type: Number, required: true },
    turno: { type: String, required: true },
    eliminada: { type: Boolean, default: false },
    historial: { type: [historialSchema], default: [] }
});

// Una caja activa no puede repetirse dentro del mismo pedido.
etiquetaSchema.index({ pedido: 1, caja: 1 }, { unique: true, partialFilterExpression: { eliminada: false } });

const Etiqueta = mongoose.model('Etiqueta', etiquetaSchema, 'etiquetas');
export default Etiqueta;
