# Especificación Técnica y Funcional — Proyecto BikeStore (ADSO SENA)

## 1. Arquitectura y Reglas Técnicas
- **Backend:** `bikestore-backend/` (Node.js + Express en ES Modules, `mysql2/promise`, JWT, `bcrypt`, puerto `4000`). Mantener middleware centralizado `errorHandler` y respuestas JSON uniformes (`{ ok, mensaje, ... }`) con códigos HTTP semánticos (200, 201, 400, 401, 403, 404, 409, 500). Consultas SQL siempre parametrizadas (`?`).
- **Frontend:** `bikestore-frontend/` (React + Vite, `AuthContext`, `CartContext` con persistencia en `localStorage` bajo `bikestore_cart`, `clienteAxios` en `http://localhost:4000/api`).
- **Limpieza:** Eliminar carpeta antigua `backend/`, `bikestore-backend/servidor.js` y lockfiles/package.json sueltos en la raíz. No tocar `.env` ni `node_modules`.

## 2. Modelo de Base de Datos (`tienda` en MySQL)
Respetar las entidades y llaves del diagrama ER/Relacional del proyecto, añadiendo solo los campos operativos indispensables:
- `usuario`: `id_usuario` (PK), `nombre`, `correo` (UNIQUE), `password` (hash bcrypt), `rol` (`'admin'` | `'cliente'`), `activo` (TINYINT(1) DEFAULT 1).
- `categoria`: `id_categoria` (PK), `nombre` (UNIQUE).
- `articulo`: `id_articulo` (PK), `id_categoria` (FK -> `categoria.id_categoria`), `nombre`, `descripcion`, `precio`, `stock`, `imagen_url`, `activo` (TINYINT(1) DEFAULT 1).
- `pedido`: `id_pedido` (PK), `id_usuario` (FK -> `usuario.id_usuario`), `fecha` (DATETIME), `estado` (`'pendiente'`, `'pagado'`, `'completado'`, `'cancelado'`).
- `detalle_pedido`: `id_detalle_pedido` (PK), `id_pedido` (FK -> `pedido.id_pedido`), `id_articulo` (FK -> `articulo.id_articulo`), `cantidad`, `precio_unitario`.
- `pago`: `id_pago` (PK), `id_pedido` (FK UNIQUE -> `pedido.id_pedido`), `monto`, `metodo_pago`, `fecha_pago`, `estado_pago`.
- `entrada_mercancia` (trazabilidad HU-07): `id_entrada` (PK), `id_articulo` (FK -> `articulo.id_articulo`), `id_usuario` (FK -> `usuario.id_usuario`), `cantidad`, `observacion`, `fecha_entrada` (DATETIME).

## 3. Requerimientos Funcionales a Cumplir
- **Catálogo (RF-01 a RF-04):** Público sin login; mostrar imagen, nombre, precio y disponibilidad (`stock > 0` y `activo = 1`); filtrar por categoría; ordenar por precio ascendente/descendente; mensajes claros si está vacío o hay error de API.
- **Carrito (RF-05 a RF-08):** Agregar desde catálogo/detalle, acumular sin superar `stock`, mostrar precio unitario, cantidad, subtotal y total, botones `+`/`-` (deshabilitar `+` al llegar a `stock`; eliminar al bajar a `0`), eliminar ítem, vaciar carrito y persistir en `localStorage` (`bikestore_cart`).
- **Compras y Pagos (RF-09 a RF-12):** Resumen previo del pedido antes de pagar; checkout autenticado en transacción MySQL que crea `pedido` (con ID único), `detalle_pedido`, registro en `pago` (pago simulado con datos de cuenta y dirección de envío) y descuenta `stock` en `articulo`; mostrar confirmación con número de pedido.
- **Usuarios y Auth (RF-13 a RF-16):** Registro con validación de correo único y contraseña hasheada; login por `correo` y `password` con JWT y redirección según `rol`; flujo funcional de recuperación/restablecimiento de contraseña (`RF-16`).
- **Admin Productos (RF-17 a RF-20):** Solo `admin`; consultar, buscar y filtrar productos (incluyendo inactivos); crear artículo; actualizar precio, stock y datos; inactivación lógica (`activo = 0`).
- **Entradas de Mercancía (HU-07):** Solo `admin`; registrar entrada de mercancía (`cantidad > 0`) en transacción que inserta en `entrada_mercancia` e incrementa `articulo.stock`, y consultar historial de entradas.
- **Dashboard e Informes (RF-21 a RF-26):** Solo `admin`; métricas reales (ventas totales, cantidad de pedidos, productos más vendidos, alertas de bajo stock), filtros por rango de fechas y categoría, y exportación de informes en Excel (`.xlsx`/`.csv`) y PDF.
- **Admin Usuarios y Seguridad (RF-27 a RF-31):** Solo `admin`; listar y buscar usuarios, cambiar `rol`, activar/desactivar (`activo`) y eliminar cuentas (protegiendo integridad referencial), más control de acceso por rol en backend y frontend.