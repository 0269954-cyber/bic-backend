import mongoose from 'mongoose';

const conectionMongo = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO);
        console.log(`Conexión a mongo exitosa desde: ${conn.connection.host}`);
    } catch (error) {
        console.error(`ERROR: ${error.message}`);
        process.exit(1);
    }
};

export default conectionMongo;
