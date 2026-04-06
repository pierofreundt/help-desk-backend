# Help Desk Backend — Guia del Docente

Backend del sistema Help Desk para el taller practico de Angular.
Construido con Node.js, Express, Prisma y PostgreSQL.

> ADVERTENCIA: Este proyecto es exclusivamente para uso en talleres academicos y demos.
> No usar en produccion real sin revision de seguridad.

---

## Stack tecnologico

- **Runtime:** Node.js 18+
- **Framework:** Express 4
- **ORM:** Prisma 5
- **Base de datos:** PostgreSQL
- **Autenticacion:** JWT (jsonwebtoken)
- **Hashing:** bcrypt
- **Deploy:** Render (Web Service + PostgreSQL)

---

## Estructura del proyecto

```
help-desk-backend/
├── src/
│   ├── app.js              # Configuracion de Express (cors, rutas, error handler)
│   ├── server.js           # Inicio del servidor HTTP
│   ├── routes/
│   │   ├── auth.routes.js  # POST /api/auth/login, GET /api/auth/me
│   │   └── ticket.routes.js# CRUD completo de tickets (rutas protegidas)
│   ├── controllers/
│   │   ├── auth.controller.js   # Recibe HTTP, llama al servicio, responde
│   │   └── ticket.controller.js # CRUD de tickets
│   ├── middlewares/
│   │   └── auth.middleware.js   # Verifica JWT en cada request protegida
│   ├── services/
│   │   ├── auth.service.js      # Logica de login, verificacion de credenciales
│   │   └── ticket.service.js    # Logica CRUD con filtro por userId
│   └── utils/
│       └── errors.js            # AppError + handleError middleware
└── prisma/
    ├── schema.prisma        # Definicion de modelos User, Ticket y enums
    └── seed.js              # Crea 10 alumnos + 3 tickets cada uno
```

---

## Configuracion inicial paso a paso

### 1. Instalar dependencias

```bash
cd help-desk-backend
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita el archivo `.env` con tus valores:

```env
DATABASE_URL="postgresql://usuario:password@host:5432/nombre_bd"
JWT_SECRET="genera-un-secreto-seguro-de-al-menos-32-caracteres"
PORT=3000
CORS_ORIGIN="http://localhost:4200"
```

Para generar un JWT_SECRET seguro:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Crear las tablas en la base de datos

```bash
npx prisma migrate dev --name init
```

Esto crea las tablas User, Ticket y los enums en PostgreSQL.

### 4. Poblar la base de datos con datos de prueba

```bash
node prisma/seed.js
```

Esto crea los 10 alumnos demo con sus tickets de prueba e imprime la tabla de credenciales.

### 5. Iniciar el servidor

```bash
# Desarrollo (con auto-reload)
npm run dev

# Produccion
npm start
```

El servidor queda disponible en `http://localhost:3000`.

Verificar que funciona:
```bash
curl http://localhost:3000/health
```

---

## Endpoints de la API

### Autenticacion

| Metodo | Ruta | Auth | Descripcion |
|--------|------|------|-------------|
| POST | /api/auth/login | No | Iniciar sesion |
| GET | /api/auth/me | Si | Ver usuario actual |

### Tickets

| Metodo | Ruta | Auth | Descripcion |
|--------|------|------|-------------|
| GET | /api/tickets | Si | Listar mis tickets |
| GET | /api/tickets/:id | Si | Ver un ticket |
| POST | /api/tickets | Si | Crear ticket |
| PUT | /api/tickets/:id | Si | Actualizar ticket |
| PATCH | /api/tickets/:id/status | Si | Cambiar solo el estado |
| DELETE | /api/tickets/:id | Si | Eliminar ticket |

---

## Ejemplos con curl

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "alumno01@test.com", "password": "Taller2026"}'
```

Respuesta:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": 1, "name": "Alumno 01", "email": "alumno01@test.com" }
}
```

### Listar tickets (reemplaza TOKEN por el token obtenido en el login)

```bash
curl http://localhost:3000/api/tickets \
  -H "Authorization: Bearer TOKEN"
```

### Crear ticket

```bash
curl -X POST http://localhost:3000/api/tickets \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "Mi primer ticket", "description": "Descripcion del problema aqui", "priority": "HIGH"}'
```

### Cambiar estado de un ticket

```bash
curl -X PATCH http://localhost:3000/api/tickets/1/status \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "CLOSED"}'
```

---

## Despliegue en Render

### Paso 1: Crear base de datos PostgreSQL en Render

1. Inicia sesion en https://render.com
2. Click en "New +" > "PostgreSQL"
3. Configuracion:
   - Name: `helpdesk-db`
   - Database: `helpdesk`
   - User: `helpdesk_user`
   - Region: Oregon (US West) — mas estable para Latam
   - Plan: Free
4. Click "Create Database"
5. Espera 2-3 minutos hasta que el estado sea "Available"
6. Copia la **External Database URL** — la necesitas para DATABASE_URL

### Paso 2: Crear el Web Service en Render

1. Click en "New +" > "Web Service"
2. Conecta tu repositorio de GitHub
3. Configuracion:
   - Name: `helpdesk-api`
   - Region: Oregon (US West) — misma que la BD
   - Branch: main
   - Runtime: Node
   - Build Command: `npm install && npx prisma generate && npx prisma migrate deploy`
   - Start Command: `npm start`
   - Plan: Free
4. En "Environment Variables" agrega:

| Variable | Valor |
|----------|-------|
| DATABASE_URL | (la External Database URL de tu PostgreSQL) |
| JWT_SECRET | (genera uno seguro con el comando de arriba) |
| PORT | 3000 |
| CORS_ORIGIN | https://tu-frontend.vercel.app |
| NODE_ENV | production |

5. Click "Create Web Service"
6. Espera 5-10 minutos para el primer deploy

### Paso 3: Correr el seed en produccion

Una vez que el servicio este desplegado, corre el seed desde tu maquina local
apuntando a la base de datos de produccion:

```bash
DATABASE_URL="tu-external-database-url" node prisma/seed.js
```

O abre la consola de Render (pestaña "Shell") y corre:
```bash
node prisma/seed.js
```

### Paso 4: Verificar que funciona

```bash
curl https://tu-api.onrender.com/health
curl -X POST https://tu-api.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "alumno01@test.com", "password": "Taller2026"}'
```

---

## Tabla de usuarios demo

Estos usuarios se crean con el seed. Entregalos individualmente a cada alumno.

| Usuario | Email | Contrasena |
|---------|-------|------------|
| Alumno 01 | alumno01@test.com | Taller2026 |
| Alumno 02 | alumno02@test.com | Taller2026 |
| Alumno 03 | alumno03@test.com | Taller2026 |
| Alumno 04 | alumno04@test.com | Taller2026 |
| Alumno 05 | alumno05@test.com | Taller2026 |
| Alumno 06 | alumno06@test.com | Taller2026 |
| Alumno 07 | alumno07@test.com | Taller2026 |
| Alumno 08 | alumno08@test.com | Taller2026 |
| Alumno 09 | alumno09@test.com | Taller2026 |
| Alumno 10 | alumno10@test.com | Taller2026 |

---

## Por que cada alumno ve solo sus tickets

La seguridad se implementa en dos capas:

**Capa 1: El JWT contiene el userId**
Cuando un alumno hace login, el servidor genera un JWT con:
```json
{ "userId": 3, "name": "Alumno 03", "email": "alumno03@test.com" }
```

**Capa 2: El servicio siempre filtra por userId**
Cada query de tickets incluye `where: { userId: req.user.userId }`.
Aunque Alumno 03 conozca el ID de un ticket de Alumno 07,
el backend devolvera 404 porque el filtro `userId: 3` no coincide.

Codigo relevante en `ticket.service.js`:
```javascript
// Esto hace imposible ver tickets ajenos:
const ticket = await prisma.ticket.findFirst({
  where: {
    id: ticketId,
    userId: userId  // <-- Esta linea es la clave de seguridad
  }
});
```

---

## Arquitectura del frontend Angular

### Estructura de carpetas

```
src/app/
├── core/
│   ├── guards/auth.guard.ts        # Protege rutas que requieren login
│   ├── interceptors/jwt.interceptor.ts  # Agrega JWT a cada peticion HTTP
│   └── services/
│       ├── auth.service.ts         # Estado de autenticacion (signal currentUser)
│       └── ticket.service.ts       # CRUD de tickets via HttpClient
├── models/
│   ├── user.model.ts               # Interfaces: User, LoginRequest, LoginResponse
│   └── ticket.model.ts             # Interfaces: Ticket, DTOs, enums
├── pages/
│   ├── login/                      # Formulario de login
│   ├── dashboard/                  # Panel con estadisticas
│   ├── ticket-list/                # Lista de tickets del usuario
│   ├── ticket-create/              # Formulario crear ticket
│   ├── ticket-edit/                # Formulario editar ticket
│   └── ticket-detail/              # Vista de un ticket
└── shared/
    └── navbar/                     # Barra de navegacion
```

### Flujo de autenticacion

1. El alumno ingresa email y password en el LoginComponent
2. LoginComponent llama a `authService.login(email, password)`
3. AuthService hace POST /api/auth/login
4. El backend verifica credenciales y devuelve un JWT
5. AuthService guarda el JWT en localStorage y actualiza el signal `currentUser`
6. LoginComponent recibe la respuesta exitosa y navega a /dashboard
7. En cada peticion posterior, el jwtInterceptor lee el token de localStorage
   y lo agrega como header: `Authorization: Bearer TOKEN`
8. El authGuard verifica que haya token antes de mostrar rutas protegidas

### Como funciona el interceptor

El interceptor funcional `jwtInterceptor` se ejecuta automaticamente para
TODA peticion HTTP que hace Angular. Esto incluye las de TicketService y AuthService.

```typescript
// Se ejecuta antes de cada peticion
const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const token = authService.getToken();
  if (!token) return next(req);            // Sin token: pasa sin cambios
  const authReq = req.clone({              // Con token: agrega el header
    headers: req.headers.set('Authorization', `Bearer ${token}`)
  });
  return next(authReq);
};
```

### Como funciona el guard

El guard `authGuard` se ejecuta antes de renderizar cualquier ruta protegida.
Si el usuario no tiene token, lo redirige a /login automaticamente.

---

## Problemas comunes y soluciones

**Error: Cannot connect to database**
- Verifica que DATABASE_URL este correctamente configurado
- En Render, usa la External Database URL (no la Internal)
- Verifica que el servidor PostgreSQL este "Available" en Render

**Error: CORS blocked**
- Verifica que CORS_ORIGIN coincida exactamente con la URL del frontend
- Sin slash al final: `https://mi-app.vercel.app` (correcto)
- Con slash al final: `https://mi-app.vercel.app/` (incorrecto)

**Error: JWT secret not defined**
- Verifica que JWT_SECRET este en las variables de entorno de Render
- No uses el valor del .env.example — genera uno nuevo y seguro

**El seed no crea usuarios / Error de prisma**
- Corre `npx prisma generate` antes del seed si cambiaste el schema
- Verifica que las migraciones esten aplicadas: `npx prisma migrate deploy`

**Render apaga el servicio despues de 15 minutos sin peticiones (plan free)**
- La primera peticion despues de "dormir" puede tardar 30-60 segundos
- Avisa a los alumnos que si ven timeout al inicio, esperen y reintenten
- Puedes usar un servicio como UptimeRobot para hacer ping periodico
