import ExcelJS from 'exceljs';

const enviarExcel = async (res, nombre, columnas, filas) => {
    const workbook = new ExcelJS.Workbook();
    const hoja = workbook.addWorksheet('Reporte');
    hoja.columns = columnas.map(c => ({ header: c.titulo, key: c.clave, width: c.ancho || 22 }));
    hoja.getRow(1).font = { bold: true };
    filas.forEach(fila => hoja.addRow(fila));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${nombre}"`);
    res.send(Buffer.from(await workbook.xlsx.writeBuffer()));
};

export default enviarExcel;
