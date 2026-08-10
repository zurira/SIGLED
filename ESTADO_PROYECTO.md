# SIGLED — Estado del Proyecto
## Documento de referencia técnica

---

## Arquitectura General

```
SIGLED (instancia por empresa)
├── Backend:  Node.js + Express + MySQL
├── Frontend: React + Vite
└── Comunicación en tiempo real: WebSocket (ws)

Panel Superadmin (proyecto independiente — pendiente)
└── Consulta GET /api/metrics de cada instancia via API key
```

---

## Módulos Implementados

### Módulo 1 — Autenticación
**Estado: ✅ Completo**

| Funcionalidad | Archivo |
|--------------|---------|
| Registro con OTP por correo | `auth.service.js`, `auth.controller.js` |
| Login con bloqueo por 3 intentos | `auth.service.js`, `usuario.model.js` |
| 2FA por correo | `auth.service.js`, `Verify2FAPage.jsx` |
| Recuperación de contraseña | `auth.service.js` |
| Cambio de contraseña forzado (temporal) | `CambiarContrasenaPage.jsx`, `auth.service.js` |
| Rate limiting en login | `rateLimit.middleware.js` |

**Flujo contraseña temporal:**
```
Admin crea titular → contraseña_temporal = 1 en BD
→ Titular hace login → verificar2FA devuelve contrasena_temporal: true
→ Frontend redirige a /cambiar-contrasena
→ Titular establece contraseña → contrasena_temporal = 0
→ Acceso normal al sistema
```

---

### Módulo 2 — Identidad
**Estado: ✅ Completo**
- INE, Pasaporte, CURP, Acta de nacimiento, Cédula, Visa
- Fecha de vencimiento con alerta 30 días antes
- Upload de archivos con validación magic bytes

---

### Módulo 3 — Finanzas
**Estado: ✅ Completo**
- Cuentas bancarias, CLABE, tarjetas
- Inversiones (CETES, bursátil)
- Beneficiarios con porcentaje
- Múltiples archivos por cuenta

---

### Módulo 4 — Bienes
**Estado: ✅ Completo**
- Bienes inmuebles (residencial, comercial, terrenos)
- Bienes muebles (vehículos, no vehículos)
- Servicios del inmueble (tabla `bienes_servicios`)
- Copropiedad y arrendamiento

---

### Módulo 5 — Fiscal
**Estado: ✅ Completo**
- RFC, CIEC, e.firma con fecha de vencimiento
- Persona física y moral

---

### Módulo 6 — Informativos (Accesos Digitales)
**Estado: ✅ Completo**
- Cuentas digitales, correos, redes sociales
- Credenciales cifradas con AES

---

### Módulo 5B — Previsión
**Estado: ✅ Completo**
- Seguros de vida, gastos médicos, etc.
- AFORE (IMSS, ISSSTE)

---

### Módulo 5C — Testamento
**Estado: ✅ Completo** *(formulario corregido)*
- Datos notariales (notario, notaría, instrumento, lugar, fecha)
- Herederos con parentesco y asignación
- Albaceas con teléfono

---

### Módulo 6 — Contactos + Matriz de Accesos
**Estado: ✅ Completo**
- CRUD de contactos
- Matriz interactiva contactos × documentos
- 4 niveles: Sin Acceso, Solo correo, Acceso limitado, Acceso total
- Auto-limpieza de permisos al eliminar contacto
- Modal de consulta muestra permisos activos por contacto

---

### Módulo 7 — Notificaciones
**Estado: ✅ Completo**
- WebSocket en tiempo real (`wsManager.js`)
- Tipos: Vencimiento, Error archivo, Liberación, Acceso fallido, Recordatorio, Resumen mensual, Sistema
- Cron jobs: vencimientos 08:00 diario, resumen mensual día 1, recordatorio contactos día 1
- Correos con templates HTML
- Rate limiting en subida de archivos (magic bytes)
- Campana con punto rojo en todos los headers
- Página `/notificaciones` con lista de cards

**Variables de entorno requeridas:**
```
EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS
FRONTEND_URL
```

---

### Módulo 8 — Evento de Liberación del Legado
**Estado: ✅ Completo**

**Flujo completo:**
```
/solicitar-liberacion (público, sin auth)
  → OCR en background (Tesseract.js)
  → Selección automática de 5 guardianes (mayor puntaje Matriz)
  → Correo a cada guardián con enlace /guardian/:token
  → Votos con evidencia (mínimo 3/5 para confirmar)
  → Liberación inmediata EN PARALELO con ventana 30 días para titular
  → /cancelar-liberacion/:token (sin contraseña, un solo uso)
  → Si no cancela en 30 días → LEGADO_LIBERADO (irreversible)
```

**Tablas BD:**
- `liberacion_solicitudes` — registro de cada solicitud
- `liberacion_guardianes` — votos por guardián
- `liberacion_tokens_cancelacion` — token del titular
- `liberacion_log` — auditoría completa

**Variables de entorno requeridas:**
```
AES_KEY          # Clave 32 chars para cifrado de actas
JWT_SECRET       # Para tokens de guardianes y cancelación
```

**Pendiente (próxima versión):**
- Instalar `tesseract.js` y `node-cron`: `npm install tesseract.js node-cron ws --save`

---

### Módulo Admin — Panel del Administrador de Empresa
**Estado: ✅ Completo (nueva implementación)**

**Rol:** `ADMIN_EMPRESA` (id = 3 en tabla `roles`)

**Qué puede hacer:**
- Ver métricas de la instancia (conteos, nunca datos privados)
- Crear titulares con contraseña temporal + envío de credenciales por correo
- Bloquear/desbloquear cuentas
- Supervisar solicitudes de liberación activas (solo estado y fechas)

**Qué NO puede hacer:**
- Ver documentos, archivos, recuerdos ni cartas de titulares
- Ver contraseñas ni datos cifrados
- Modificar la Matriz de Accesos de un titular

**Endpoints backend:**
```
GET    /api/admin/metricas
GET    /api/admin/titulares?pagina=1&busqueda=...
GET    /api/admin/titulares/:id
POST   /api/admin/titulares              ← crea titular con contraseña temporal
PATCH  /api/admin/titulares/:id/bloquear
PATCH  /api/admin/titulares/:id/desbloquear
GET    /api/admin/liberaciones

GET    /api/metrics   ← para superadmin externo (API key, no JWT)
```

**Rutas frontend:**
```
/admin           → AdminDashboard.jsx (métricas)
/admin/usuarios  → AdminUsuariosPage.jsx (CRUD titulares)
```

**Variables de entorno requeridas:**
```
SUPERADMIN_API_KEY   # Clave para endpoint /api/metrics
EMPRESA_NOMBRE       # Nombre mostrado en respuesta de /api/metrics
```

---

## Seguridad Implementada

| Medida | Dónde |
|--------|-------|
| `helmet` — headers HTTP seguros | `app.js` |
| CORS estricto con lista blanca | `app.js` |
| Rate limiting login (10/15min) | `rateLimit.middleware.js` |
| Rate limiting liberación (3/hora) | `liberacion.routes.js` |
| Validación magic bytes en uploads | `validarArchivo.middleware.js` |
| JWT en todas las rutas privadas | `auth.middleware.js` |
| Auditoría de accesos | `audit.middleware.js` |
| Validación propiedad archivos | `fileOwnership.middleware.js` |
| Bloqueo de cuenta (3 intentos) | `auth.service.js` |
| Login endpoint respuesta genérica (no revela si usuario existe) | `auth.service.js` |
| Rutas de recuerdos: usuario_id del token, no URL | `recuerdo.routes.js` |
| Validación propiedad en servicio recuerdos | `recuerdo.service.js` |
| Middleware verificarAdmin para panel admin | `admin.middleware.js` |
| API key para endpoint externo /api/metrics | `admin.middleware.js` |

---

## Estructura de Archivos Clave

```
backend/src/
├── config/
│   ├── db.js                    ← Pool MySQL
│   └── db.migrator.js           ← Migraciones automáticas al arrancar
├── controllers/
│   ├── auth.controller.js
│   ├── admin.controller.js      ← NUEVO
│   ├── bienes.controller.js
│   ├── contactos.controller.js
│   ├── documentos.controller.js
│   ├── finanzas.controller.js
│   ├── fiscal.controller.js
│   ├── identidad.controller.js
│   ├── informativos.controller.js
│   ├── liberacion.controller.js ← NUEVO
│   ├── matriz_accesos.controller.js ← NUEVO
│   ├── notificacion.controller.js   ← NUEVO
│   ├── perfil.controller.js
│   ├── prevision.controller.js
│   ├── recuerdo.controller.js
│   └── testamento.controller.js
├── middlewares/
│   ├── admin.middleware.js       ← NUEVO (verificarAdmin + verificarApiKey)
│   ├── audit.middleware.js
│   ├── auth.middleware.js
│   ├── errores.middleware.js
│   ├── fileOwnership.middleware.js ← NUEVO
│   ├── rateLimit.middleware.js
│   ├── upload.middleware.js
│   ├── validacion.middleware.js
│   └── validarArchivo.middleware.js ← NUEVO (magic bytes)
├── models/
│   ├── admin.model.js           ← NUEVO
│   ├── bienes.model.js
│   ├── codigo.model.js
│   ├── contacto.model.js
│   ├── documento.model.js
│   ├── finanzas.model.js
│   ├── fiscal.model.js
│   ├── identidad.model.js
│   ├── informativos.model.js
│   ├── liberacion.model.js      ← NUEVO
│   ├── matriz_accesos.model.js  ← NUEVO
│   ├── notificacion.model.js    ← NUEVO
│   ├── perfil.model.js
│   ├── prevision.model.js
│   ├── recuerdo.model.js
│   ├── testamento.model.js
│   └── usuario.model.js
├── routes/
│   ├── admin.routes.js          ← NUEVO
│   ├── auth.routes.js
│   ├── contactos.routes.js
│   ├── documentos.routes.js
│   ├── identidad.routes.js
│   ├── liberacion.routes.js     ← NUEVO
│   ├── notificaciones.routes.js ← NUEVO
│   ├── perfil.routes.js
│   └── recuerdo.routes.js
└── services/
    ├── admin.service.js         ← NUEVO
    ├── auth.service.js
    ├── bienes.service.js
    ├── contacto.service.js
    ├── cronJobs.js              ← NUEVO
    ├── documentos.service.js
    ├── email.service.js         ← EXTENDIDO (6 templates nuevos)
    ├── finanzas.service.js
    ├── fiscal.service.js
    ├── identidad.service.js
    ├── informativos.service.js
    ├── liberacion.service.js    ← NUEVO
    ├── matriz_accesos.service.js ← NUEVO
    ├── notificacion.service.js  ← NUEVO
    ├── ocr.service.js           ← NUEVO
    ├── perfil.service.js
    ├── prevision.service.js
    ├── recuerdo.service.js
    ├── testamento.service.js
    └── wsManager.js             ← NUEVO

frontend/src/
├── context/
│   ├── AuthContext.jsx
│   ├── NotificacionesContext.jsx ← NUEVO
│   ├── RecuerdosContext.jsx
│   └── ToastContext.jsx
├── pages/
│   ├── admin/
│   │   ├── AdminDashboard.jsx   ← NUEVO
│   │   └── AdminUsuariosPage.jsx ← NUEVO
│   ├── CambiarContrasenaPage.jsx ← NUEVO
│   ├── CancelarLiberacionPage.jsx ← NUEVO
│   ├── ContactoPage.jsx
│   ├── DashboardPage.jsx        ← EXTENDIDO (banners notificaciones + liberación)
│   ├── DocumentosPage.jsx
│   ├── GuardianPage.jsx         ← NUEVO
│   ├── MatrizAccesosPage.jsx    ← NUEVO
│   ├── NotificacionesPage.jsx   ← NUEVO
│   ├── RecuerdosPage.jsx
│   └── SolicitarLiberacionPage.jsx ← NUEVO
└── services/
    ├── admin.service.js         ← NUEVO
    ├── documentos.service.js    ← EXTENDIDO
    ├── liberacion.service.js    ← NUEVO
    └── notificaciones.service.js ← NUEVO
```

---

## Variables de Entorno (.env)

```env
# Base de datos
DB_HOST=localhost
DB_PORT=3306
DB_USER=sigled_user
DB_PASSWORD=tu_password
DB_NAME=sigled

# Servidor
PORT=4000

# Autenticación
JWT_SECRET=tu_secreto_jwt_minimo_32_chars

# Frontend
FRONTEND_URL=http://localhost:5173

# Email
EMAIL_HOST=smtp.tuproveedor.com
EMAIL_PORT=587
EMAIL_USER=tu@correo.com
EMAIL_PASS=tu_password_email

# Cifrado (para actas de defunción)
AES_KEY=clave_aes_exactamente_32_caracteres

# Admin externo (para superadmin central)
SUPERADMIN_API_KEY=genera_con_openssl_rand_hex_32
EMPRESA_NOMBRE=Nombre de tu empresa

# Almacenamiento
VITE_STORAGE_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000/ws
```

---

## Comandos de instalación

```bash
# Backend
cd backend
npm install
npm install ws node-cron tesseract.js multer --save

# Frontend
cd frontend
npm install
```

---

## Pendientes para próxima versión

| Tarea | Complejidad |
|-------|-------------|
| Docker Compose + Dockerfile | Media |
| Panel superadmin central (proyecto independiente) | Media |
| Manual de despliegue para cliente | Baja |
| Refresh tokens (JWT de larga duración) | Media |
| Log de auditoría completo por acción | Baja |
| Integración SMS para ventana cancelación titular | Media |
| Despliegue en producción con HTTPS | Depende del hosting |
