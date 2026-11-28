import mongoose from 'mongoose';

const productoSchema = mongoose.Schema({
    nombre: { type: String, required: true, trim: true, unique: true }
});

const Producto = mongoose.model('Producto', productoSchema, 'productos');
export default Producto;
