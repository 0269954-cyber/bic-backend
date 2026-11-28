import ExcelJS from 'exceljs';

const clave = (valor) => String(valor || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_]+/g, '');

// El documento permite XLSX/CSV, pero no define columnas: usamos un formato de ejemplo propio.
const importarPedidos = async (archivo) => {
    const workbook = new ExcelJS.Workbook();
    const nombre = archivo.originalname.toLowerCase();
    if (nombre.endsWith('.csv')) {
        const { Readable } = await import('node:stream');
        await workbook.csv.read(Readable.from(archivo.buffer));
    } else if (nombre.endsWith('.xlsx')) {
        await workbook.xlsx.load(archivo.buffer);
    } else {
        const error = new Error('Solo se aceptan archivos .xlsx o .csv');
        error.status = 400;
        throw error;
    }
    const hoja = workbook.worksheets[0];
    if (!hoja || hoja.rowCount < 2) {
        const error = new Error('El archivo está vacío o no tiene pedidos');
        error.status = 400;
        throw error;
    }
    const indices = {};
    hoja.getRow(1).eachCell((celda, numero) => { indices[clave(celda.text)] = numero; });
    const nombres = ['numeroPedido', 'cantidad', 'producto', 'cliente', 'fecha'];
    if (nombres.some(c => !indices[clave(c)])) {
        const error = new Error('Columnas requeridas: numeroPedido, cantidad, producto, cliente, fecha');
        error.status = 400;
        throw error;
    }
    const pedidos = [];
    const vistos = new Set();
    hoja.eachRow((fila, numeroFila) => {
        if (numeroFila === 1) return;
        if (!fila.hasValues) return;
        const dato = nombre => fila.getCell(indices[clave(nombre)]);
        const numeroPedido = String(dato('numeroPedido').text || '').trim();
        const cantidad = Number(dato('cantidad').value);
        const producto = String(dato('producto').text || '').trim();
        const cliente = String(dato('cliente').text || '').trim();
        const rawFecha = dato('fecha').value;
        const fecha = rawFecha instanceof Date ? rawFecha : new Date(String(rawFecha));
        if (!numeroPedido || !Number.isInteger(cantidad) || cantidad <= 0 || !producto || !cliente || !Number.isFinite(fecha.getTime())) {
            throw Object.assign(new Error(`Datos inválidos en fila ${numeroFila}`), { status: 400 });
        }
        if (vistos.has(numeroPedido)) throw Object.assign(new Error(`Pedido duplicado en archivo: ${numeroPedido}`), { status: 400 });
        vistos.add(numeroPedido);
        pedidos.push({ numeroPedido, cantidad, producto, cliente, fecha });
    });
    return pedidos;
};

export default importarPedidos;
