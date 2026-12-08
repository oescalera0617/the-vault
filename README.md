# Proyecto Full-Stack: The Vault, Tienda en Línea de Videojuegos Retro

## Descripción

Tienda en línea de videojuegos, consolas y accesorios retro (hasta la sexta generación) de Nintendo, Sony, Xbox y Sega. Incluye autenticación con JWT, CRUD de productos, carrito, pago simulado, pedidos, lista de deseos, reseñas, notificaciones y un sistema de intercambio: el cliente envía un juego por correo y el personal lo acepta (acreditando saldo en tienda) o lo rechaza.

El pago es una demostración: no se procesan cobros reales.

- **Sitio:** https://the-vault-web.netlify.app
- **API:** https://the-vault-api-hm1l.onrender.com

_Nota: La API usa un plan gratuito que se suspende al estar inactiva; la primera carga puede tardar hasta un minuto._

## Requisitos

- Node.js 18 o superior
- PostgreSQL (mediante un proyecto gratuito de Supabase)
- HTML, CSS y JavaScript con Bulma (sin compilación)
- Visual Studio Code con la extensión Live Server

## Instalación

```bash
git clone https://github.com/oescalera0617/the-vault.git
cd the-vault/backend
npm install
cp .env.example .env
```

1. Crear un proyecto en [Supabase](https://supabase.com) y ejecutar los scripts de `backend/database/` en orden desde el Editor SQL.
2. Completar `backend/.env` con `SUPABASE_URL` (termina en `.supabase.co`) y `SUPABASE_KEY` (clave pública).
3. Colocar esos mismos valores en `frontend/js/config.js`.

## Ejecución

```bash
# Backend (http://localhost:3000)
cd backend
npm start
# Frontend: abrir frontend/index.html con Live Server (http://127.0.0.1:5500)
```

Para crear una cuenta de personal, ejecutar en el Editor SQL de Supabase:

```sql
update public.profiles set role = 'employee'
where id = (select id from auth.users where email = 'correo@ejemplo.com');
```

## Estructura del Proyecto

```
the-vault/
├── backend/
│   ├── database/
│   ├── index.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── *.html
│   ├── css/
│   ├── js/
│   └── assets/
└── docs/
    ├── documentacion.pdf
    ├── manual_usuario.pdf
    └── documentacion_tecnica.pdf
```
