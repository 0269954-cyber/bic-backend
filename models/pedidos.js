import mongoose from 'mongoose';

const pedidoSchema = mongoose.Schema({
    numeroPedido: { type: String, required: true, unique: true, trim: true },
    cantidad: { type: Number, required: true, min: 1, validate: Number.isInteger },
    producto: { type: String, required: true, trim: true },
    cliente: { type: String, required: true, trim: true },
    fecha: { type: Date, required: true },
    estatus: { type: String, enum: ['no iniciado', 'progreso', 'terminado'], default: 'no iniciado' },
    numeroCajas: { type: Number, default: 0 },
    porcentajeAvance: { type: Number, default: 0 }
});

const Pedido = mongoose.model('Pedido', pedidoSchema, 'pedidos');
export default Pedido;
