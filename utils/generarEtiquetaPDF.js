import PDFDocument from 'pdfkit';

// Diseño sencillo de referencia. Debe compararse contra el diseño del Figma antes de la entrega.
const generarEtiquetaPDF = (etiqueta) => new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: [420, 280], margin: 22 });
    const partes = [];
    pdf.on('data', data => partes.push(data));
    pdf.on('end', () => resolve(Buffer.concat(partes)));
    pdf.on('error', reject);
    pdf.rect(10, 10, 400, 260).stroke();
    pdf.font('Helvetica-Bold').fontSize(17).text('Etiqueta de producción - Lapiceras BIG', 26, 24, { align: 'center', width: 368 });
    pdf.moveTo(20, 60).lineTo(400, 60).stroke();
    pdf.font('Helvetica').fontSize(14);
    pdf.text(`Pedido: ${etiqueta.pedido}`, 30, 82);
    pdf.text(`Cliente: ${etiqueta.cliente}`, 30, 115);
    pdf.text(`Producto: ${etiqueta.producto}`, 30, 148);
    pdf.font('Helvetica-Bold').fontSize(18);
    pdf.text(`Caja: ${etiqueta.caja}`, 30, 186);
    pdf.text(`Piezas: ${etiqueta.piezas}`, 220, 186);
    pdf.font('Helvetica').fontSize(9).text(`Fecha: ${new Date(etiqueta.fecha || Date.now()).toLocaleString('es-MX')}`, 30, 239);
    pdf.end();
});

export default generarEtiquetaPDF;
