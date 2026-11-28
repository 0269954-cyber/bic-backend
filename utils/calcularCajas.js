const obtenerCapacidad = () => {
    const capacidad = Number(process.env.PIEZAS_POR_CAJA);
    if (!Number.isInteger(capacidad) || capacidad <= 0) {
        const error = new Error('Antes de importar pedidos o generar etiquetas, define PIEZAS_POR_CAJA con el profesor y configúralo en .env');
        error.status = 422;
        throw error;
    }
    return capacidad;
};

const calcularCajas = (cantidad) => Math.ceil(cantidad / obtenerCapacidad());

const calcularPiezasDeCaja = (cantidad, caja) => {
    const capacidad = obtenerCapacidad();
    const restantes = cantidad - (caja - 1) * capacidad;
    if (restantes <= 0) return 0;
    return Math.min(capacidad, restantes);
};

export { obtenerCapacidad, calcularCajas, calcularPiezasDeCaja };
