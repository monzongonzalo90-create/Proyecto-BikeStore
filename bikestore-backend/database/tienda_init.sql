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
    CONSTRAINT uq_usuario_correo UNIQUE (correo)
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
    precio DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_articulo_categoria
        FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_articulo_precio CHECK (precio >= 0),
    CONSTRAINT chk_articulo_stock CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Pedido
CREATE TABLE IF NOT EXISTS pedido (
    id_pedido INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT UNSIGNED NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(40) NOT NULL DEFAULT 'pendiente',
    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT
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

-- Datos semilla iniciales
INSERT IGNORE INTO categoria (id_categoria, nombre) VALUES
    (1, 'Bicicletas'),
    (2, 'Accesorios'),
    (3, 'Iluminacion'),
    (4, 'Indumentaria');

INSERT IGNORE INTO articulo (id_articulo, id_categoria, nombre, precio, stock) VALUES
    (1, 1, 'Bicicleta MTB Trail 29', 1850000.00, 12),
    (2, 2, 'Casco Ciclismo Ruta Aero', 240000.00, 25),
    (3, 3, 'Luces LED Recargables Set', 95000.00, 30),
    (4, 4, 'Guantes Gel Anti-Vibracion', 78000.00, 18);

INSERT IGNORE INTO usuario (id_usuario, nombre, correo, password, rol) VALUES
    (1, 'Administrador BikeStore', 'admin@bikestore.local', '$2b$10$OqDW4V2Dtj5EKuu6whm1AuCeIoVFwFDAC24xnh4Nv0gEhQcsrgt4i', 'admin'),
    (2, 'Cliente Demo', 'cliente@bikestore.local', '$2b$10$OqDW4V2Dtj5EKuu6whm1AuCeIoVFwFDAC24xnh4Nv0gEhQcsrgt4i', 'cliente');
