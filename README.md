# Backend — ProyectoW / BIC

Node.js + Express + Mongoose (MongoDB Atlas externa). Organizado igual que el ejemplo de productos del profesor: `config`, `models`, `routes`, `server.js`; se agregan `middleware` y `utils` por las funciones adicionales del Sistema BIC.

1. Copia `.env.example` a `.env`.
2. Configura `MONGO` (URI de Atlas terminada en `/BIC` antes de los parámetros) y `JWT_SECRET`.
3. En la terminal: `npm install` y `npm run dev`.
4. Prueba `GET http://localhost:5000/`.

### API principal

- `POST /api/auth/login`: número de empleado y contraseña.
- `GET /api/productos`: listado autenticado.
- `GET /api/pedidos`: solo Administrador.
- `POST /api/pedidos/importar`: Administrador, `multipart/form-data`, campo `archivo` .xlsx/.csv.
- `DELETE /api/pedidos/:id`: solo pedido no iniciado, Administrador.
- `GET|POST|PUT|DELETE /api/empleados`: Administrador (en PUT/DELETE, usar `/:id`).
- `GET /api/etiquetas/opciones`, `GET /api/etiquetas/preview`, `GET /api/etiquetas/preview/pdf`: Operador.
- `POST /api/etiquetas`: Operador, body `{"pedido":"BIC-1001"}`; requiere `PIEZAS_POR_CAJA`.
- `GET /api/etiquetas`, `GET /api/etiquetas/:id/pdf`, `POST /api/etiquetas/:id/reimprimir`: autenticado.
- `DELETE /api/etiquetas/:id`: Operador propietario (borrado lógico).
- `GET /api/etiquetas/exportar/excel`: Administrador.
- `GET /api/reportes/turno`, `GET /api/reportes/turno/excel`: Operador.

Las rutas distintas de `login` exigen encabezado `Authorization: Bearer TOKEN`. Las contraseñas se almacenan como hash bcrypt. Los usuarios de prueba que ya creaste en Atlas se mantienen en Atlas.

**Pendientes por precisar con el profesor:** capacidad de piezas por caja, formato real de importación, horas de turno, edición que mueva una etiqueta a otro pedido y formato visual exacto del PDF.
