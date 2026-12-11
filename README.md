# Ferrex · Control de inventario

Sistema completo de control de inventario para ferreterías con **base de datos 100% funcional y persistente**.

## Características

- ✅ Login con sesión (admin / 1234 y cajero / 1234)
- ✅ Productos (alta, edición, baja)
- ✅ Entradas y salidas de inventario (actualizan stock en tiempo real)
- ✅ Proveedores
- ✅ Alertas de stock bajo
- ✅ Reportes + descarga CSV
- ✅ Restablecer datos de ejemplo
- ✅ **Base de datos persistente** en archivo `data/ferrex.json` (sobrevive reinicios del servidor)

## Requisitos

- Node.js 18 o superior

## Instalación y uso

```bash
cd ferrex-full
npm install
npm start
```

Abre en el navegador: **http://localhost:3000**

### Credenciales de prueba

| Usuario | Contraseña |
|---------|------------|
| admin   | 1234       |
| cajero  | 1234       |

## Estructura

```
ferrex-full/
├── server.js          # API REST + servidor Express
├── db.js              # Capa de base de datos (JSON atómico)
├── package.json
├── data/
│   └── ferrex.json    # Base de datos (se crea sola)
└── public/
    ├── index.html
    ├── app.js         # Frontend
    ├── styles.css
    └── Ferrex.jpeg
```

## API (resumen)

| Método | Ruta                    | Descripción              |
|--------|-------------------------|--------------------------|
| POST   | /api/login              | Iniciar sesión           |
| POST   | /api/logout             | Cerrar sesión            |
| GET    | /api/me                 | Usuario actual           |
| GET    | /api/productos          | Listar productos         |
| POST   | /api/productos          | Crear producto           |
| PUT    | /api/productos/:id      | Editar producto          |
| DELETE | /api/productos/:id      | Eliminar (si no tiene movimientos) |
| GET    | /api/proveedores        | Listar proveedores       |
| POST   | /api/proveedores        | Crear proveedor          |
| PUT    | /api/proveedores/:id    | Editar proveedor         |
| DELETE | /api/proveedores/:id    | Eliminar proveedor       |
| GET    | /api/movimientos        | Listar movimientos (?tipo=Entrada\|Salida) |
| POST   | /api/movimientos        | Registrar entrada/salida |
| POST   | /api/reset              | Restablecer datos (solo admin) |

## Notas técnicas

- La base de datos es un archivo JSON con escrituras atómicas (write + rename).
- Todas las operaciones de stock se hacen de forma segura en el servidor.
- Las sesiones usan cookies (express-session).
- El frontend es el mismo diseño original de Ferrex, adaptado a la API.

¡Listo para usar en tu ferretería!
