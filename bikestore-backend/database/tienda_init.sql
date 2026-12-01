-- ============================================================================
-- Script de inicializacion de base de datos: tienda (BikeStore - MySQL)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS tienda
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE tienda;

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
    id_rol INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    es_admin TINYINT(1) NOT NULL DEFAULT 0,
    rol VARCHAR(30) NOT NULL DEFAULT 'cliente',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuarios_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Categorias
CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_categoria VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Productos (catalogo y administracion)
CREATE TABLE IF NOT EXISTS productos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NULL,
    precio DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    categoria VARCHAR(80) NOT NULL DEFAULT 'General',
    imagen_url VARCHAR(500) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT chk_productos_precio CHECK (precio >= 0),
    CONSTRAINT chk_productos_stock CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Articulos (inventario)
CREATE TABLE IF NOT EXISTS articulos (
    ID INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    precio_compra DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    stock_minimo INT NOT NULL DEFAULT 0,
    stock_maximo INT NOT NULL DEFAULT 0,
    imagen VARCHAR(500) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Pedidos
CREATE TABLE IF NOT EXISTS pedidos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNSIGNED NOT NULL,
    total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    estado VARCHAR(40) NOT NULL DEFAULT 'pendiente',
    fecha_pedido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pedidos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Detalle de pedidos
CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto
        FOREIGN KEY (producto_id) REFERENCES productos(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Datos semilla iniciales
INSERT IGNORE INTO roles (id_rol, nombre_rol) VALUES
    (1, 'admin'),
    (2, 'cliente');

INSERT IGNORE INTO usuarios (id, nombre, email, password, es_admin, rol) VALUES
    (1, 'Administrador BikeStore', 'admin@bikestore.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 1, 'admin'),
    (2, 'Cliente Demo', 'cliente@bikestore.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 0, 'cliente');

INSERT IGNORE INTO categorias (id_categoria, nombre_categoria) VALUES
    (1, 'Bicicletas'),
    (2, 'Accesorios'),
    (3, 'Iluminacion'),
    (4, 'Indumentaria');

INSERT IGNORE INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen_url, activo) VALUES
    (1, 'Bicicleta MTB Trail 29', 'Marco de aluminio ligero, suspension delantera y frenos de disco.', 1850000.00, 12, 'Bicicletas', NULL, 1),
    (2, 'Casco Ciclismo Ruta Aero', 'Casco ventilado con ajuste micrometrico y correas reflectivas.', 240000.00, 25, 'Accesorios', NULL, 1),
    (3, 'Luces LED Recargables Set', 'Luz frontal de alta potencia y luz trasera roja con carga USB.', 95000.00, 30, 'Iluminacion', NULL, 1),
    (4, 'Guantes Gel Anti-Vibracion', 'Palma acolchada en gel y tejido transpirable para rutas largas.', 78000.00, 18, 'Indumentaria', NULL, 1);
    