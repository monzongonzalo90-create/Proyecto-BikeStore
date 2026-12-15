-- ============================================================================
-- Script de inicialización de base de datos: tienda (BikeStore - MySQL)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS tienda
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE tienda;

-- 1. Usuario
CREATE TABLE IF NOT EXISTS usuario (
    id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(30) NOT NULL DEFAULT 'cliente',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_usuario_correo UNIQUE (correo),
    CONSTRAINT chk_usuario_rol CHECK (rol IN ('admin', 'cliente')),
    CONSTRAINT chk_usuario_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Categoría
CREATE TABLE IF NOT EXISTS categoria (
    id_categoria INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    CONSTRAINT uq_categoria_nombre UNIQUE (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Artículo
CREATE TABLE IF NOT EXISTS articulo (
    id_articulo INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_categoria INT UNSIGNED NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NULL,
    precio DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    imagen_url VARCHAR(500) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_articulo_categoria
        FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_articulo_precio CHECK (precio >= 0),
    CONSTRAINT chk_articulo_stock CHECK (stock >= 0),
    CONSTRAINT chk_articulo_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Pedido
CREATE TABLE IF NOT EXISTS pedido (
    id_pedido INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT UNSIGNED NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(40) NOT NULL DEFAULT 'pendiente',
    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_pedido_estado CHECK (estado IN ('pendiente', 'pagado', 'completado', 'cancelado'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Detalle de pedido
CREATE TABLE IF NOT EXISTS detalle_pedido (
    id_detalle_pedido INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT UNSIGNED NOT NULL,
    id_articulo INT UNSIGNED NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_detalle_pedido_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detalle_pedido_articulo
        FOREIGN KEY (id_articulo) REFERENCES articulo(id_articulo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT uq_detalle_pedido_articulo UNIQUE (id_pedido, id_articulo),
    CONSTRAINT chk_detalle_cantidad CHECK (cantidad > 0),
    CONSTRAINT chk_detalle_precio CHECK (precio_unitario >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Pago
CREATE TABLE IF NOT EXISTS pago (
    id_pago INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT UNSIGNED NOT NULL,
    monto DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    metodo_pago VARCHAR(50) NOT NULL,
    fecha_pago DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado_pago VARCHAR(40) NOT NULL DEFAULT 'pendiente',
    CONSTRAINT uq_pago_id_pedido UNIQUE (id_pedido),
    CONSTRAINT fk_pago_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_pago_monto CHECK (monto >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Entrada de mercancía (trazabilidad HU-07)
CREATE TABLE IF NOT EXISTS entrada_mercancia (
    id_entrada INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_articulo INT UNSIGNED NOT NULL,
    id_usuario INT UNSIGNED NOT NULL,
    cantidad INT NOT NULL,
    observacion VARCHAR(255) NULL,
    fecha_entrada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_entrada_articulo
        FOREIGN KEY (id_articulo) REFERENCES articulo(id_articulo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_entrada_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_entrada_cantidad CHECK (cantidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Datos semilla iniciales
-- ============================================================================

INSERT IGNORE INTO categoria (id_categoria, nombre) VALUES
    (1, 'Bicicletas'),
    (2, 'Accesorios'),
    (3, 'Iluminación'),
    (4, 'Indumentaria');

INSERT IGNORE INTO articulo (id_articulo, id_categoria, nombre, descripcion, precio, stock, imagen_url, activo) VALUES
    (1, 1, 'Bicicleta MTB Trail 29', 'Marco de aluminio hidroformado, suspensión delantera de 120 mm, frenos de disco hidráulicos y transmisión de 12 velocidades.', 1850000.00, 12, '/images/bicicleta_montana.jpg', 1),
    (2, 1, 'Bicicleta de Ruta Aero Carbon', 'Cuadro aerodinámico ultraligero orientado a velocidad en carretera, transmisión de 22 velocidades y rines de perfil alto.', 3290000.00, 6, '/images/biclicleta_ruta.jpg', 1),
    (3, 2, 'Casco Urbano Ventilado Pro', 'Casco ligero con carcasa en policarbonato, ajuste micrométrico trasero y sistema de ventilación de 18 canales.', 240000.00, 25, '/images/casco_urbano.jpg', 1),
    (4, 3, 'Luz Delantera LED Recargable', 'Faro frontal de alta intensidad (800 lúmenes) resistente a salpicaduras IPX5 con batería recargable por USB-C.', 95000.00, 30, '/images/lus_delantera.jpg', 1),
    (5, 4, 'Guantes Ciclismo Gel Anti-Vibración', 'Palma anatómica con inserciones en gel de alta densidad, tejido transpirable y cierre ajustable en velcro.', 78000.00, 18, '/images/guante_ciclismo.jpg', 1),
    (6, 1, 'Bicicleta MTB Cross Country 27.5', 'Bicicleta versátil para trocha y ciudad con bloqueo remoto en horquilla, llantas todo terreno y sillín ergonómico.', 1490000.00, 8, '/images/bicicleta_montana.jpg', 1);

-- Contraseña inicial de ambos usuarios demo: 123456 (hash bcrypt)
INSERT IGNORE INTO usuario (id_usuario, nombre, correo, password, rol, activo) VALUES
    (1, 'Administrador BikeStore', 'admin@bikestore.local', '$2b$10$OqDW4V2Dtj5EKuu6whm1AuCeIoVFwFDAC24xnh4Nv0gEhQcsrgt4i', 'admin', 1),
    (2, 'Cliente Demo', 'cliente@bikestore.local', '$2b$10$OqDW4V2Dtj5EKuu6whm1AuCeIoVFwFDAC24xnh4Nv0gEhQcsrgt4i', 'cliente', 1);

INSERT IGNORE INTO entrada_mercancia (id_entrada, id_articulo, id_usuario, cantidad, observacion) VALUES
    (1, 1, 1, 12, 'Carga inicial de inventario MTB Trail 29'),
    (2, 2, 1, 6, 'Carga inicial de inventario Ruta Aero Carbon'),
    (3, 3, 1, 25, 'Ingreso inicial de cascos urbanos'),
    (4, 4, 1, 30, 'Ingreso inicial de luces LED recargables'),
    (5, 5, 1, 18, 'Ingreso inicial de guantes de ciclismo'),
    (6, 6, 1, 8, 'Ingreso inicial MTB Cross Country 27.5');
