/**
 * @file adminMiddleware.js
 * @description Middleware para verificar privilegios de administrador de forma unificada.
 */
export const esUsuarioAdmin = (usuario) => {
    if (!usuario) return false;
    return (
        usuario.rol === 'admin' ||
        usuario.es_admin === true ||
        usuario.es_admin === 1 ||
        usuario.esAdmin === true
    );
};

export const verificarAdmin = (req, res, next) => {
    try {
        if (!esUsuarioAdmin(req.usuario)) {
            return res.status(403).json({
                ok: false,
                mensaje: "Acceso denegado. Se requieren privilegios de administrador."
            });
        }
        next();
    } catch (error) {
        console.error("Error en adminMiddleware:", error.message);
        return res.status(500).json({
            ok: false,
            mensaje: "Error interno en la validación de administrador."
        });
    }
};
