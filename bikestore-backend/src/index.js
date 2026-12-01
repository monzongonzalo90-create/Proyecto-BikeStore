import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Importación de rutas
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import informesRoutes from './routes/informesRoutes.js';
import articuloRoutes from './routes/articuloRoutes.js';
import productoRoutes from './routes/productoRoutes.js';
import categoriasRoutes from './routes/categoriasRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import usuariosRoutes from './routes/usuariosRoutes.js';
import ventasRoutes from './routes/ventasRoutes.js';

dotenv.config();

const app = express();

// Middlewares globales
app.use(express.json());
app.use(cors());

// Endpoint de salud del servidor (Health Check) para pruebas de integración
app.get('/api/health', (req, res) => {
    res.status(200).json({
        estado: 'OK',
        servicio: 'BikeStore Backend API',
        timestamp: new Date().toISOString()
    });
});

// Configuración de Endpoints / Rutas
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', dashboardRoutes);
app.use('/api/admin', informesRoutes);
app.use('/api', articuloRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/ventas', ventasRoutes);

// Manejo centralizado de rutas no encontradas (404)
app.use((req, res) => {
    return res.status(404).json({
        ok: false,
        mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    });
});

// Middleware global de manejo de errores (errorHandler)
app.use((err, req, res, next) => {
    console.error('Error centralizado:', err.message);

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || err.status || (
        ['ER_DUP_ENTRY', '23505'].includes(err.code) ? 409 :
        ['ER_BAD_FIELD_ERROR', 'ER_NO_SUCH_TABLE', 'ER_PARSE_ERROR'].includes(err.code) ? 400 :
        500
    );

    const mensaje = statusCode === 500
        ? 'Error interno del servidor'
        : (err.message || 'Error en la solicitud');

    return res.status(statusCode).json({
        ok: false,
        mensaje,
        ...(process.env.NODE_ENV === 'development' && { detalle: err.message })
    });
});

// Configuración del puerto dinámico y arranque único del servidor
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`Servidor corriendo exitosamente en el puerto ${PORT}`);
});
