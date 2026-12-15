const formatearMoneda = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const formatearFecha = (valor) => {
  if (!valor) return 'N/A';
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? String(valor) : d.toLocaleString('es-CO');
};

const descargarBlob = (blob, nombreArchivo) => {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
};

const escaparCeldaCSV = (valor) => {
  const texto = String(valor ?? '');
  if (/[",\n\r;]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
};

// Exportación compatible con Microsoft Excel (.csv UTF-8 con BOM)
export const exportarInformeCSV = (informe = [], resumen = {}, filtros = {}) => {
  const encabezados = [
    'Referencia',
    'Fecha',
    'Estado Pedido',
    'Cliente',
    'Correo',
    'Artículo',
    'Categoría',
    'Cantidad',
    'Precio Unitario',
    'Subtotal',
    'Método Pago',
    'Estado Pago',
  ];

  const filas = informe.map((fila) => [
    fila.referencia || `PED-${fila.id_pedido}`,
    formatearFecha(fila.fecha),
    fila.estado_pedido,
    fila.cliente,
    fila.correo,
    fila.articulo,
    fila.categoria,
    fila.cantidad,
    fila.precio_unitario,
    fila.subtotal,
    fila.metodo_pago,
    fila.estado_pago,
  ]);

  const lineas = [
    `Informe de Ventas BikeStore;Fecha inicio: ${filtros.fechaInicio || 'Todas'};Fecha fin: ${filtros.fechaFin || 'Todas'};Categoría: ${filtros.categoriaNombre || 'Todas'}`,
    encabezados.map(escaparCeldaCSV).join(','),
    ...filas.map((f) => f.map(escaparCeldaCSV).join(',')),
    '',
    `Pedidos únicos,${resumen.pedidosUnicos ?? 0}`,
    `Total unidades,${resumen.totalUnidades ?? 0}`,
    `Total ingresos,${resumen.totalIngresos ?? 0}`,
  ];

  const contenido = '\uFEFF' + lineas.join('\r\n');
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const fechaTag = new Date().toISOString().slice(0, 10);
  descargarBlob(blob, `informe_ventas_bikestore_${fechaTag}.csv`);
};

// Codifica texto a WinAnsi (bytes 0x20-0xFF) escapando caracteres especiales PDF
const escaparTextoPDF = (texto) =>
  String(texto ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\xFF]/g, '?');

const textoABytesLatin1 = (cadena) => {
  const bytes = new Uint8Array(cadena.length);
  for (let i = 0; i < cadena.length; i++) {
    const code = cadena.charCodeAt(i);
    bytes[i] = code <= 255 ? code : 63; // '?'
  }
  return bytes;
};

// Generación de PDF 1.4 multipágina sin dependencias externas (RF-26)
export const exportarInformePDF = (informe = [], resumen = {}, filtros = {}) => {
  const lineas = [
    'INFORME DE VENTAS - BIKESTORE',
    `Generado: ${new Date().toLocaleString('es-CO')}`,
    `Filtros -> Inicio: ${filtros.fechaInicio || 'Todas'} | Fin: ${filtros.fechaFin || 'Todas'} | Categoria: ${filtros.categoriaNombre || 'Todas'}`,
    `Resumen -> Registros: ${resumen.totalRegistros ?? informe.length} | Pedidos unicos: ${resumen.pedidosUnicos ?? 0} | Unidades: ${resumen.totalUnidades ?? 0} | Ingresos: ${formatearMoneda(resumen.totalIngresos ?? 0)}`,
    '----------------------------------------------------------------------------------------------------',
    'PEDIDO   | FECHA               | CLIENTE           | ARTICULO                    | CANT | SUBTOTAL',
    '----------------------------------------------------------------------------------------------------',
  ];

  informe.forEach((fila) => {
    const ref = String(fila.referencia || `PED-${fila.id_pedido}`).slice(0, 8).padEnd(8, ' ');
    const fecha = formatearFecha(fila.fecha).slice(0, 19).padEnd(19, ' ');
    const cliente = String(fila.cliente || '').slice(0, 17).padEnd(17, ' ');
    const articulo = String(fila.articulo || '').slice(0, 27).padEnd(27, ' ');
    const cant = String(fila.cantidad ?? 0).padStart(4, ' ');
    const sub = formatearMoneda(fila.subtotal);
    lineas.push(`${ref} | ${fecha} | ${cliente} | ${articulo} | ${cant} | ${sub}`);
  });

  if (informe.length === 0) {
    lineas.push('No hay registros de ventas para los filtros seleccionados.');
  }

  const lineasPorPagina = 48;
  const paginas = [];
  for (let i = 0; i < lineas.length; i += lineasPorPagina) {
    paginas.push(lineas.slice(i, i + lineasPorPagina));
  }

  const objetos = [];
  // 1: Catalog, 2: Pages, 3: Font Courier (tabla alineada)
  objetos.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const idsPaginas = [];
  let siguienteId = 4;

  const objetosPaginas = [];
  for (const bloque of paginas) {
    const pageId = siguienteId++;
    const contentId = siguienteId++;
    idsPaginas.push(`${pageId} 0 R`);

    let stream = 'BT\n/F1 8.5 Tf\n36 756 Td\n13 TL\n';
    bloque.forEach((linea, idx) => {
      const escaped = escaparTextoPDF(linea);
      stream += idx === 0 ? `(${escaped}) Tj\n` : `T* (${escaped}) Tj\n`;
    });
    stream += 'ET\n';

    objetosPaginas.push({
      id: pageId,
      body: `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    });
    objetosPaginas.push({
      id: contentId,
      body: `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`,
    });
  }

  objetos.push(`2 0 obj\n<< /Type /Pages /Kids [${idsPaginas.join(' ')}] /Count ${paginas.length} >>\nendobj\n`);
  objetos.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n');
  objetosPaginas.forEach((o) => objetos.push(o.body));

  let pdfStr = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objetos) {
    offsets.push(pdfStr.length);
    pdfStr += obj;
  }

  const xrefOffset = pdfStr.length;
  pdfStr += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdfStr += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdfStr += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([textoABytesLatin1(pdfStr)], { type: 'application/pdf' });
  const fechaTag = new Date().toISOString().slice(0, 10);
  descargarBlob(blob, `informe_ventas_bikestore_${fechaTag}.pdf`);
};
