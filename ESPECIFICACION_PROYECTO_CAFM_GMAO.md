# ESPECIFICACIÓN: PLATAFORMA CAFM/GMAO PARA VILLAS DE LUJO
## Desarrollo en Laragon + Despliegue en Hosting Compartido/VPS (SIN DOCKER)

**Fecha:** 2026-03-13  
**Versión:** 2.1 (Laragon + Hosting Compartido/VPS)  
**Stack:** Node.js + PostgreSQL + Redis + MinIO/S3  
**Deployment:** cPanel Hosting / VPS Simple con PM2  
**Autor:** Equipo de Desarrollo

---

## ⚠️ IMPORTANTE: SIN DOCKER - ENFOQUE TRADICIONAL

Esta especificación está optimizada para:
- ✅ **Desarrollo local:** Laragon en Windows (recursos mínimos)
- ✅ **Producción:** Hosting compartido cPanel O VPS sencillo de bajo costo
- ✅ **Sin Docker:** Despliegue directo de archivos Node.js
- ✅ **PM2:** Gestor de procesos para ejecutar y monitorear la app
- ✅ **Google Cloud Storage / AWS S3:** Para almacenamiento (no MinIO local)
- ✅ **Escalabilidad:** Fácil de expandir sin complejidad de contenedores

---

## TABLA DE CONTENIDOS

1. [Stack Tecnológico](#1-stack-tecnológico)
2. [Requisitos e Instalación Laragon](#2-requisitos-e-instalación-laragon)
3. [Estructura del Proyecto](#3-estructura-del-proyecto)
4. [Configuración Local (.env.local)](#4-configuración-local-envlocal)
5. [Desarrollo Local sin Docker](#5-desarrollo-local-sin-docker)
6. [Package.json y Scripts](#6-packagejson-y-scripts)
7. [Descripción General del Proyecto](#7-descripción-general-del-proyecto)
8. [Arquitectura Técnica](#8-arquitectura-técnica)
9. [Módulos y Funcionalidades](#9-módulos-y-funcionalidades)
10. [Interfaces Frontend](#10-interfaces-frontend)
11. [Base de Datos](#11-base-de-datos)
12. [Seguridad y Roles](#12-seguridad-y-roles)
13. [Integraciones](#13-integraciones)
14. [Despliegue en Hosting cPanel](#14-despliegue-en-hosting-cPanel)
15. [Despliegue en VPS Sencillo](#15-despliegue-en-vps-sencillo)
16. [PM2: Gestor de Procesos](#16-pm2-gestor-de-procesos)
17. [CI/CD Pipeline Simple](#17-cicd-pipeline-simple)
18. [Monitoreo y Logs](#18-monitoreo-y-logs)
19. [Backup y Recuperación](#19-backup-y-recuperación)
20. [Roadmap de Implementación](#20-roadmap-de-implementación)

---

## 1. STACK TECNOLÓGICO

### Desarrollo Local (Laragon Windows)

```
┌─────────────────────────────────────────────────────┐
│           LARAGON (Windows 10/11)                   │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ✅ Node.js v18+ LTS (instalado en Laragon)        │
│     • Backend API (Antigravity/Express)             │
│     • Frontend dev server (Vite)                    │
│     • CLI Tools                                     │
│                                                     │
│  ✅ PostgreSQL 14+ (servicio de Laragon)           │
│     Puerto: 5432                                    │
│     Usuario: postgres                               │
│                                                     │
│  ✅ Redis 6+ (servicio de Laragon)                 │
│     Puerto: 6379                                    │
│     Cache, Sessions, Real-time                     │
│                                                     │
│  ⚠️  Almacenamiento: Google Cloud Storage           │
│     (desarrollo local: carpeta /uploads)            │
│                                                     │
│  ✅ MailHog (para pruebas de email)                │
│     Puerto: 1025 (SMTP) / 8025 (Web)               │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Producción (Hosting Compartido cPanel)

```
┌─────────────────────────────────────────────────────┐
│         HOSTING cPanel (Compartido)                 │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ✅ Node.js (soportado por cPanel)                 │
│     • App ejecutada con PM2                         │
│     • Puerto interno: 3000+                         │
│                                                     │
│  ✅ PostgreSQL (BD externa)                        │
│     • Hosting proveedor o AWS RDS                  │
│                                                     │
│  ✅ Redis (caché externa)                          │
│     • Redis Cloud (gratuito o pagado)              │
│     • O incluido en hosting                         │
│                                                     │
│  ✅ Google Cloud Storage                           │
│     • Almacenamiento de archivos                   │
│                                                     │
│  ✅ SendGrid / AWS SES                             │
│     • Email SMTP                                    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Producción (VPS Sencillo)

```
┌─────────────────────────────────────────────────────┐
│     VPS Ubuntu 20.04+ (DigitalOcean/Linode)        │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ✅ Node.js v18+ LTS                               │
│     • Instalado con NVM o paquetes                 │
│                                                     │
│  ✅ PostgreSQL 14+ (instalado localmente)          │
│     Puerto: 5432                                    │
│                                                     │
│  ✅ Redis 6+ (instalado localmente)                │
│     Puerto: 6379                                    │
│                                                     │
│  ✅ Nginx / Apache (reverse proxy)                 │
│     • Enrutamiento a Node.js                       │
│     • SSL/TLS automático                           │
│                                                     │
│  ✅ PM2 (gestor de procesos)                       │
│     • Monitoreo y auto-restart                     │
│                                                     │
│  ✅ Google Cloud Storage / AWS S3                  │
│     • Almacenamiento                               │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 2. REQUISITOS E INSTALACIÓN LARAGON

### 2.1 Instalar Laragon

```bash
# 1. Descargar desde https://laragon.org/download/
# 2. Ejecutar instalador
# 3. Instalar componentes: Node.js, PostgreSQL, Redis
# 4. Iniciar Laragon: Click en "Start All"
```

### 2.2 Verificar Instalación

```bash
# Abrir Terminal en Laragon (botón Terminal en la interfaz)

node --version     # v18+
npm --version      # v9+
psql --version     # PostgreSQL 14+
redis-cli ping     # PONG
```

### 2.3 Crear Base de Datos

```bash
psql -U postgres

# Dentro de psql:
CREATE DATABASE cafm_development;
CREATE USER cafm_user WITH PASSWORD 'tu_contraseña_segura';
GRANT ALL PRIVILEGES ON DATABASE cafm_development TO cafm_user;
\c cafm_development
GRANT SCHEMA public TO cafm_user;
\q
```

### 2.4 Clonar Proyecto

```bash
cd C:\laragon\www
git clone <tu-repo-url> cafm-gmao
cd cafm-gmao
npm install
```

---

## 3. ESTRUCTURA DEL PROYECTO

```
cafm-gmao/
│
├── .env.example              # Template (commit a repo)
├── .env.local                # Variables locales (NO commit)
├── .env.production           # Variables producción (NO commit)
├── .gitignore
├── README.md
│
├── src/
│   ├── main.ts               # Entry point
│   ├── app.module.ts
│   │
│   ├── config/
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── redis.config.ts
│   │   ├── storage.config.ts  # Google Cloud Storage
│   │   ├── mail.config.ts
│   │   └── logger.config.ts
│   │
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── guards/
│   │   └── strategies/
│   │
│   ├── users/
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── entities/user.entity.ts
│   │   └── dtos/
│   │
│   ├── assets/
│   │   ├── assets.controller.ts
│   │   ├── assets.service.ts
│   │   ├── entities/asset.entity.ts
│   │   └── dtos/
│   │
│   ├── work-orders/
│   │   ├── work-orders.controller.ts
│   │   ├── work-orders.service.ts
│   │   ├── entities/
│   │   └── dtos/
│   │
│   ├── maintenance/
│   │   ├── maintenance.controller.ts
│   │   ├── maintenance.service.ts
│   │   └── entities/
│   │
│   ├── cleaning/
│   │   ├── cleaning.controller.ts
│   │   ├── cleaning.service.ts
│   │   └── entities/
│   │
│   ├── inventory/
│   │   ├── inventory.controller.ts
│   │   ├── inventory.service.ts
│   │   └── entities/
│   │
│   ├── reports/
│   │   ├── reports.controller.ts
│   │   ├── reports.service.ts
│   │   └── dtos/
│   │
│   ├── notifications/
│   │   ├── email.service.ts
│   │   ├── sms.service.ts
│   │   ├── notifications.gateway.ts  # WebSockets
│   │   └── queues/
│   │
│   ├── storage/
│   │   ├── storage.service.ts  # Google Cloud Storage
│   │   └── utils/
│   │
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── factories/
│   │
│   └── common/
│       ├── decorators/
│       ├── guards/
│       ├── interceptors/
│       └── utils/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── public/
│   ├── vite.config.ts
│   ├── package.json
│   └── tsconfig.json
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── jest.config.js
│
├── scripts/
│   ├── deploy.sh           # Deploy a producción
│   ├── migrate.js          # Ejecutar migraciones
│   ├── seed.js             # Ejecutar seeds
│   ├── backup.sh           # Backup de BD
│   └── pm2-start.sh        # Iniciar con PM2
│
├── uploads/                # Carpeta local de archivos (desarrollo)
│
├── logs/                   # Logs de la aplicación
│
├── package.json
├── tsconfig.json
└── pm2.config.js          # Configuración PM2
```

---

## 4. CONFIGURACIÓN LOCAL (.env.local)

### Archivo: `.env.example`

```bash
# ====================================
# ENTORNO
# ====================================
NODE_ENV=development
PORT=3000
API_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173
APP_NAME=CAFM Platform

# ====================================
# BASE DE DATOS - PostgreSQL (Laragon)
# ====================================
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cafm_development
DB_USER=cafm_user
DB_PASSWORD=tu_contraseña_segura
DB_SSL=false
DB_POOL_MIN=2
DB_POOL_MAX=10
DATABASE_URL=postgresql://cafm_user:tu_contraseña_segura@localhost:5432/cafm_development

# ====================================
# REDIS (Laragon)
# ====================================
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# ====================================
# ALMACENAMIENTO - Google Cloud Storage
# ====================================
STORAGE_TYPE=gcs                    # 'gcs' para Google Cloud, 's3' para AWS
GCS_PROJECT_ID=tu-proyecto-gcs
GCS_BUCKET_NAME=cafm-development
GCS_KEY_FILE=./gcs-key.json         # Ruta a archivo de credenciales

# Alternativa: AWS S3
# AWS_REGION=us-east-1
# AWS_S3_BUCKET=cafm-development
# AWS_ACCESS_KEY_ID=
# AWS_SECRET_ACCESS_KEY=

# Para desarrollo: carpeta local
UPLOAD_DIR=./uploads

# ====================================
# EMAIL - MailHog (Local)
# ====================================
MAIL_DRIVER=smtp
MAIL_HOST=localhost
MAIL_PORT=1025
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM=noreply@cafm.local
MAIL_FROM_NAME="CAFM Platform"

# ====================================
# JWT Y SEGURIDAD
# ====================================
JWT_SECRET=tu_secret_ultra_seguro_cambiar_siempre
JWT_EXPIRATION=24h
JWT_REFRESH_SECRET=tu_refresh_secret_seguro
JWT_REFRESH_EXPIRATION=7d
PASSWORD_SALT_ROUNDS=10
CORS_ORIGIN=http://localhost:5173,http://localhost:3000

# ====================================
# LOGGING
# ====================================
LOG_LEVEL=debug
LOG_FILE=./logs/app.log

# ====================================
# SESIONES
# ====================================
SESSION_SECRET=tu_session_secret_seguro
SESSION_TIMEOUT=3600

# ====================================
# TIMEZONE
# ====================================
TIMEZONE=Europe/Madrid
```

### Crear `.env.local`

```bash
# En PowerShell (desde raíz del proyecto)
Copy-Item .env.example .env.local

# Editar con VS Code
code .env.local
```

---

## 5. DESARROLLO LOCAL SIN DOCKER

### 5.1 Iniciar Laragon

```bash
# 1. Abrir Laragon
# 2. Click en "Start All"
# 3. Verificar que PostgreSQL y Redis estén corriendo (verde)
```

### 5.2 Instalar Dependencias

```bash
cd C:\laragon\www\cafm-gmao

npm install

# Si es la primera vez, también instalar dev dependencies
npm install --save-dev
```

### 5.3 Ejecutar Migraciones

```bash
# Crear tablas en BD
npm run migrate

# Poblar datos de prueba
npm run seed
```

### 5.4 Iniciar Servidor de Desarrollo

```bash
# Terminal 1: Backend
npm run dev

# Terminal 2: Frontend (desde otra consola)
cd frontend
npm run dev

# Acceder a:
# Frontend: http://localhost:5173
# Backend: http://localhost:3000
# MailHog UI: http://localhost:8025
```

### 5.5 Detener Servicios

```bash
# Ctrl+C en cada terminal para detener

# Si necesitas reiniciar Laragon:
# Abrir Laragon > Click en "Stop All" > "Start All"
```

---

## 6. PACKAGE.JSON Y SCRIPTS

### Archivo: `package.json`

```json
{
  "name": "cafm-gmao-platform",
  "version": "2.0.0",
  "description": "CAFM/GMAO Platform para villas de lujo",
  "main": "dist/main.js",
  "type": "module",
  "scripts": {
    "dev": "ts-node-dev --respawn src/main.ts",
    "build": "tsc",
    "start": "node dist/main.js",
    "migrate": "typeorm migration:run -d dist/config/database.config.js",
    "migrate:create": "typeorm migration:generate -n",
    "migrate:revert": "typeorm migration:revert -d dist/config/database.config.js",
    "seed": "ts-node src/database/seeds/run-seeds.ts",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src --ext .ts",
    "lint:fix": "eslint src --ext .ts --fix",
    "format": "prettier --write \"src/**/*.ts\"",
    "pm2:start": "pm2 start pm2.config.js",
    "pm2:stop": "pm2 stop cafm-app",
    "pm2:restart": "pm2 restart cafm-app",
    "pm2:logs": "pm2 logs cafm-app",
    "pm2:delete": "pm2 delete cafm-app",
    "backup:db": "bash scripts/backup.sh",
    "deploy": "bash scripts/deploy.sh"
  },
  "dependencies": {
    "@nestjs/common": "^10.0.0",
    "@nestjs/core": "^10.0.0",
    "@nestjs/platform-express": "^10.0.0",
    "@nestjs/typeorm": "^10.0.0",
    "@nestjs/jwt": "^10.0.0",
    "@nestjs/passport": "^10.0.0",
    "typeorm": "^0.3.16",
    "postgres": "^3.3.5",
    "redis": "^4.6.10",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "bcrypt": "^5.1.1",
    "nodemailer": "^6.9.7",
    "bull": "^4.11.4",
    "socket.io": "^4.7.2",
    "@google-cloud/storage": "^7.0.1",
    "axios": "^1.6.2",
    "class-validator": "^0.14.0",
    "class-transformer": "^0.5.1",
    "dotenv": "^16.3.1",
    "uuid": "^9.0.0",
    "express": "^4.18.2",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/express": "^4.17.17",
    "typescript": "^5.2.0",
    "ts-node": "^10.9.1",
    "ts-node-dev": "^2.0.0",
    "@nestjs/cli": "^10.0.0",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.3",
    "ts-jest": "^29.1.1",
    "eslint": "^8.49.0",
    "@typescript-eslint/eslint-plugin": "^6.7.0",
    "prettier": "^3.0.3",
    "pm2": "^5.3.0"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
```

### Instalación de dependencias

```bash
npm install

# Verificar instalación
npm list

# Ver versión de Node y npm
node -v
npm -v
```

---

## 7. DESCRIPCIÓN GENERAL DEL PROYECTO

### 7.1 Visión del Proyecto

Plataforma integral de gestión de facilidades (CAFM) y mantenimiento técnico (GMAO) diseñada específicamente para villas de lujo y pisos turísticos. Centraliza la comunicación entre huéspedes, personal de limpieza, técnicos y subcontratas, eliminando la gestión informal y garantizando trazabilidad total.

### 7.2 Objetivos Principales

- ✅ Reducir MTTR (Mean Time To Repair) a menos de 30 minutos
- ✅ Eliminar comunicación informal (WhatsApp, llamadas)
- ✅ Proporcionar app móvil con capacidad offline
- ✅ Generar informes de productividad y rentabilidad
- ✅ Escalar a múltiples propiedades
- ✅ Integrar sistemas IoT y sensores predictivos

### 7.3 Públicos Objetivo

| Rol | Descripción | Plataforma |
|-----|-------------|-----------|
| **Facility Manager** | Admin central, dashboards | Web Backoffice |
| **Técnico** | Recibe y ejecuta OTs | Móvil/Tablet |
| **Personal Limpieza** | Tareas de limpieza | Móvil/Tablet |
| **Subcontratas** | OTs asignadas | Móvil/Web |
| **Huésped** | Reporta problemas | Portal Web |

---

## 8. ARQUITECTURA TÉCNICA

### 8.1 Arquitectura General

```
┌─────────────────────────────────────────────────────┐
│         CAPA DE PRESENTACIÓN                         │
├──────────────┬──────────────┬──────────────┬────────┤
│ Web          │ App Móvil    │ App Tablet   │ Portal │
│ Backoffice   │ iOS/Android  │ iPad         │ Huésped│
└──────────────┴──────────────┴──────────────┴────────┘
              │
┌─────────────▼─────────────────────────────────────┐
│     API REST/GraphQL (Express.js)                 │
│  • Rate Limiting                                  │
│  • Auth/Authorization                             │
│  • Request Validation                             │
└────────────┬────────────────────────────────────┘
             │
    ┌────────┼─────────┬────────────┐
    │        │         │            │
┌───▼───┐ ┌─▼───┐ ┌───▼─┐ ┌──────▼──┐
│Assets │ │Work │ │Reports│ │Inventory│
│Service│ │Orders│ │Service│ │Service  │
└───────┘ └─────┘ └─────┘ └────────┘
    │        │         │            │
    └────────┼─────────┼────────────┘
             │
    ┌────────┼──────────────────┐
    │        │                  │
┌───▼────┐ ┌▼────────┐ ┌──────▼──┐
│PostgreSQL│ Redis   │ Google   │
│          │ Cache   │ Storage  │
└──────────┘ └────────┘ └─────────┘
```

### 8.2 Stack Tecnológico

**Backend:**
- Framework: NestJS (Express under the hood)
- BD: PostgreSQL 14+
- Caché: Redis
- ORM: TypeORM
- Autenticación: JWT + Passport
- Real-time: Socket.io
- Email: Nodemailer
- Storage: Google Cloud Storage / AWS S3
- Colas: Bull (Redis-based)

**Frontend:**
- Framework: React 18+
- Build: Vite
- UI: Material-UI / Tailwind
- Gráficos: Chart.js
- Mapas: Leaflet

**Móvil:**
- React Native / Capacitor
- Almacenamiento local: SQLite
- Sincronización offline-first

---

## 9. MÓDULOS Y FUNCIONALIDADES

### 9.1 MÓDULO: GESTIÓN DE ACTIVOS

#### Funcionalidades

```
Árbol de Activos Jerárquico
├── Villa "Casa Azul"
│   ├── Exterior
│   │   ├── Jardín
│   │   ├── Piscina
│   │   │   ├── Bomba Circulación
│   │   │   ├── Filtro
│   │   │   └── Sistema Cloración
│   │   └── Cargador EV
│   ├── Zona Técnica
│   │   ├── Aerotermia
│   │   ├── Caldera
│   │   └── Cuadro Eléctrico
│   └── Interior
│       ├── Electrodomésticos
│       └── Climatización
```

**Características:**
- Fichas técnicas completas
- Código QR único por activo
- Manuales y SOPs
- Historial de mantenimiento
- Garantía y seguros

#### Endpoints

```bash
# Activos
POST   /api/v1/assets
GET    /api/v1/assets
GET    /api/v1/assets/:id
PUT    /api/v1/assets/:id
DELETE /api/v1/assets/:id
GET    /api/v1/assets/:id/history
GET    /api/v1/assets/:id/qr

# Inventario
GET    /api/v1/inventory
POST   /api/v1/inventory/items
PUT    /api/v1/inventory/items/:id
GET    /api/v1/inventory/low-stock

# Recambios
GET    /api/v1/spare-parts
POST   /api/v1/spare-parts
```

---

### 9.2 MÓDULO: ÓRDENES DE TRABAJO

#### Flujo de Incidencias

```
REPORTE RÁPIDO (30 seg)
    ↓
ANÁLISIS AUTOMÁTICO
    ↓
ASIGNACIÓN INTELIGENTE
    ↓
EJECUCIÓN DE OT
    ↓
CIERRE Y EVALUACIÓN
```

#### Endpoints

```bash
POST   /api/v1/work-orders           # Crear OT
GET    /api/v1/work-orders           # Listar OTs
GET    /api/v1/work-orders/:id       # Detalle
PUT    /api/v1/work-orders/:id       # Actualizar
PUT    /api/v1/work-orders/:id/assign    # Asignar
PUT    /api/v1/work-orders/:id/start     # Iniciar
PUT    /api/v1/work-orders/:id/complete  # Completar
PUT    /api/v1/work-orders/:id/close     # Cerrar
POST   /api/v1/work-orders/:id/photos    # Subir fotos
POST   /api/v1/work-orders/:id/materials # Registrar materiales
```

---

### 9.3 MÓDULO: MANTENIMIENTO PREVENTIVO

#### Tareas por Defecto

```
Aerotermia:
  • Cada 3 meses: Limpieza de filtros
  • Cada 6 meses: Inspección de tuberías
  • Cada 12 meses: Recarga de refrigerante

Piscina:
  • Diaria: Test pH y cloro
  • Cada 7 días: Limpieza general
  • Cada 30 días: Inspección bomba

Electrodomésticos:
  • Cada 6 meses: Limpieza de filtros
  • Cada 12 meses: Inspección general
```

#### Generación Automática con Node Cron

```typescript
// En src/maintenance/maintenance.scheduler.ts

import { Injectable, Logger } from '@nestjs/common';
import * as cron from 'node-cron';

@Injectable()
export class MaintenanceScheduler {
  private readonly logger = new Logger(MaintenanceScheduler.name);

  constructor(private maintenanceService: MaintenanceService) {
    // Ejecutar cada día a las 2 AM
    cron.schedule('0 2 * * *', () => {
      this.generatePreventiveWorkOrders();
    });
  }

  private async generatePreventiveWorkOrders() {
    this.logger.debug('Generando órdenes de trabajo preventivas...');
    // Lógica para generar OTs
  }
}
```

---

### 9.4 MÓDULO: GESTIÓN DE LIMPIEZA

#### Turnos

```
Pre Check-in (4 horas)
├── Limpieza exhaustiva
├── Verificación electrodomésticos
├── Llenar mini-bar
└── Control de calidad

Post Check-out (3 horas)
├── Limpieza completa
├── Cambio sábanas
├── Reposición toallas
└── Reporte de daños

Mantenimiento (durante estancia)
├── Limpieza zonas comunes
├── Reposición amenities
└── Solicitudes huéspedes
```

#### Endpoints

```bash
POST   /api/v1/cleaning-schedules
GET    /api/v1/cleaning-schedules
PUT    /api/v1/cleaning-schedules/:id/start
PUT    /api/v1/cleaning-schedules/:id/complete
GET    /api/v1/cleaning-tasks/:schedule-id
PUT    /api/v1/cleaning-tasks/:id
```

---

## 10. INTERFACES FRONTEND

### 10.1 DASHBOARD PRINCIPAL

```
┌─────────────────────────────────────────────────────┐
│ CAFM PLATFORM - DASHBOARD                     👤    │
├─────────────────────────────────────────────────────┤
│                                                     │
│  KPIs PRINCIPALES                                  │
│  ├─ OTs Pendientes: 8 (🔴)                         │
│  ├─ MTTR: 23 min (✓)                               │
│  ├─ Disponibilidad: 94.2% (✓)                      │
│  └─ Satisfacción: 4.6/5 ⭐                         │
│                                                     │
│  ÚLTIMAS OTs                                        │
│  ���─ OT-47 | Fuga lavabo | ALTA | En Progreso      │
│  ├─ OT-46 | Ruido AC | MEDIA | Completada         │
│  └─ [+ 5 más]                                      │
│                                                     │
│  ACCIONES RÁPIDAS                                   │
│  ├─ [+ Nueva OT]                                    │
│  ├─ [📊 Reportes]                                   │
│  └─ [⚙️ Configuración]                             │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 10.2 APP MÓVIL

```
┌────────────────────────────┐
│ 09:45  🔋80%  📶           │
├────────────────────────────┤
│ CAFM - Hola, Juan          │
├────────────────────────────┤
│                            │
│ 🔴 EN PROGRESO            │
│ OT-47: Fuga lavabo        │
│ ⏱️ 1h 22m                 │
│ [VER] [COMPLETAR]         │
│                            │
│ 🟡 PRÓXIMAS                │
│ OT-48: Climatizador       │
│ OT-49: Filtro piscina     │
│                            │
│ [+ CREAR INCIDENCIA]       │
│                            │
├────────────────────────────┤
│ 📋  🔧  📊                 │
└────────────────────────────┘
```

---

## 11. BASE DE DATOS

### 11.1 Schema SQL Completo

```sql
-- ============================================
-- TABLA: PROPIEDADES
-- ============================================

CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  address VARCHAR(255),
  city VARCHAR(100),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: USUARIOS
-- ============================================

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'facility_manager', 'technician', 'cleaner', 'guest') DEFAULT 'technician',
  is_active BOOLEAN DEFAULT true,
  phone_number VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (email)
);

-- ============================================
-- TABLA: ACTIVOS
-- ============================================

CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id),
  parent_asset_id UUID REFERENCES assets(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  asset_type VARCHAR(100),
  model VARCHAR(255),
  serial_number VARCHAR(255),
  location_description TEXT,
  status ENUM('active', 'maintenance', 'inactive') DEFAULT 'active',
  criticality ENUM('critical', 'high', 'medium', 'low') DEFAULT 'medium',
  qr_code_url TEXT,
  manual_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (property_id, asset_type)
);

-- ============================================
-- TABLA: ÓRDENES DE TRABAJO
-- ============================================

CREATE TABLE work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id),
  asset_id UUID REFERENCES assets(id),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  work_type ENUM('corrective', 'preventive', 'cleaning') DEFAULT 'corrective',
  priority ENUM('critical', 'high', 'medium', 'low') DEFAULT 'medium',
  status ENUM('open', 'assigned', 'in_progress', 'completed', 'closed') DEFAULT 'open',
  assigned_to_user_id UUID REFERENCES users(id),
  reported_by_user_id UUID REFERENCES users(id),
  estimated_duration_minutes INT,
  actual_duration_minutes INT,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  rating INT CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (property_id, status),
  INDEX (assigned_to_user_id, status)
);

-- ============================================
-- TABLA: FOTOS DE OT
-- ============================================

CREATE TABLE work_order_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  photo_type ENUM('issue', 'progress', 'completion') NOT NULL,
  photo_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: INVENTARIO
-- ============================================

CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  current_quantity INT DEFAULT 0,
  minimum_quantity INT DEFAULT 0,
  unit_cost DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (property_id, category)
);

-- ============================================
-- TABLA: MOVIMIENTOS DE INVENTARIO
-- ============================================

CREATE TABLE inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES inventory_items(id),
  work_order_id UUID REFERENCES work_orders(id),
  movement_type ENUM('in', 'out', 'adjustment') NOT NULL,
  quantity INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: TURNOS DE LIMPIEZA
-- ============================================

CREATE TABLE cleaning_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id),
  scheduled_date DATE NOT NULL,
  shift_type ENUM('pre_checkin', 'post_checkout', 'maintenance') NOT NULL,
  status ENUM('scheduled', 'in_progress', 'completed') DEFAULT 'scheduled',
  supervisor_id UUID REFERENCES users(id),
  quality_score INT CHECK (quality_score >= 1 AND quality_score <= 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (property_id, scheduled_date)
);

-- ============================================
-- TABLA: TAREAS DE LIMPIEZA
-- ============================================

CREATE TABLE cleaning_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES cleaning_schedules(id) ON DELETE CASCADE,
  task_name VARCHAR(255) NOT NULL,
  assigned_to_user_id UUID REFERENCES users(id),
  status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending',
  estimated_minutes INT,
  actual_minutes INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: PROCEDIMIENTOS ESTÁNDAR (SOPs)
-- ============================================

CREATE TABLE standard_procedures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  steps JSON,
  estimated_time_minutes INT,
  safety_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (asset_type, title)
);
```

---

## 12. SEGURIDAD Y ROLES

### 12.1 Sistema RBAC

```typescript
export enum Role {
  ADMIN = 'admin',
  FACILITY_MANAGER = 'facility_manager',
  TECHNICIAN = 'technician',
  CLEANER = 'cleaner',
  GUEST = 'guest',
}

export enum Permission {
  CREATE_WORK_ORDER = 'create_work_order',
  VIEW_WORK_ORDER = 'view_work_order',
  EDIT_WORK_ORDER = 'edit_work_order',
  ASSIGN_WORK_ORDER = 'assign_work_order',
  CREATE_ASSET = 'create_asset',
  VIEW_INVENTORY = 'view_inventory',
  MANAGE_USERS = 'manage_users',
  VIEW_REPORTS = 'view_reports',
}

export const rolePermissionMap = {
  [Role.ADMIN]: [/* todos los permisos */],
  [Role.FACILITY_MANAGER]: [
    Permission.CREATE_WORK_ORDER,
    Permission.ASSIGN_WORK_ORDER,
    Permission.VIEW_REPORTS,
    Permission.MANAGE_USERS,
  ],
  [Role.TECHNICIAN]: [
    Permission.VIEW_WORK_ORDER,
    Permission.EDIT_WORK_ORDER,
  ],
  [Role.CLEANER]: [
    Permission.VIEW_WORK_ORDER,
    Permission.CREATE_WORK_ORDER,
  ],
  [Role.GUEST]: [
    Permission.CREATE_WORK_ORDER,
  ],
};
```

### 12.2 JWT Authentication

```typescript
// src/auth/strategies/jwt.strategy.ts

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private userService: UserService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any) {
    const user = await this.userService.getUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }
    return user;
  }
}
```

---

## 13. INTEGRACIONES

### 13.1 Google Cloud Storage

```typescript
// src/storage/storage.service.ts

import { Storage } from '@google-cloud/storage';

@Injectable()
export class StorageService {
  private storage: Storage;
  private bucket: any;

  constructor() {
    this.storage = new Storage({
      projectId: process.env.GCS_PROJECT_ID,
      keyFilename: process.env.GCS_KEY_FILE,
    });
    this.bucket = this.storage.bucket(process.env.GCS_BUCKET_NAME);
  }

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const fileName = `${Date.now()}-${file.originalname}`;
    const fileRef = this.bucket.file(fileName);

    await fileRef.save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
      },
    });

    return `gs://${process.env.GCS_BUCKET_NAME}/${fileName}`;
  }

  async deleteFile(fileUrl: string): Promise<void> {
    const fileName = fileUrl.split('/').pop();
    await this.bucket.file(fileName).delete();
  }
}
```

### 13.2 Email con SendGrid / Nodemailer

```typescript
// src/notifications/email.service.ts

import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: parseInt(process.env.MAIL_PORT),
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });
  }

  async sendWorkOrderNotification(
    email: string,
    workOrder: any,
  ): Promise<void> {
    const html = `
      <h2>Nueva Orden de Trabajo</h2>
      <p><strong>ID:</strong> ${workOrder.id}</p>
      <p><strong>Título:</strong> ${workOrder.title}</p>
      <p><strong>Prioridad:</strong> ${workOrder.priority}</p>
    `;

    await this.transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: `Nueva OT: ${workOrder.title}`,
      html,
    });
  }
}
```

### 13.3 WebSockets con Socket.io

```typescript
// src/notifications/notifications.gateway.ts

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: '/notifications',
  cors: { origin: '*' },
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets: Map<string, string> = new Map();

  handleConnection(client: Socket) {
    const userId = client.handshake.auth.userId;
    this.userSockets.set(userId, client.id);
  }

  handleDisconnect(client: Socket) {
    const userId = client.handshake.auth.userId;
    this.userSockets.delete(userId);
  }

  notifyUser(userId: string, event: string, data: any) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.server.to(socketId).emit(event, data);
    }
  }

  broadcastAll(event: string, data: any) {
    this.server.emit(event, data);
  }
}
```

---

## 14. DESPLIEGUE EN HOSTING cPanel

### 14.1 Preparar Aplicación para Producción

```bash
# 1. Compilar TypeScript
npm run build

# 2. Crear archivo .env.production con credenciales reales
cp .env.example .env.production
# Editar .env.production con valores de producción

# 3. Comprimir para subir
zip -r cafm-app-prod.zip dist node_modules public .env.production package.json package-lock.json
```

### 14.2 Subir a cPanel

```bash
# 1. Conectar via FTP o File Manager en cPanel
# 2. Navegar a public_html o subdirectorio
# 3. Subir cafm-app-prod.zip
# 4. Extraer ZIP en cPanel File Manager

# O via SSH si está disponible:
sftp usuario@tu-hosting.com
put cafm-app-prod.zip
cd public_html
unzip cafm-app-prod.zip
```

### 14.3 Configurar Node.js en cPanel

```bash
# 1. Acceder a cPanel
# 2. Buscar "Setup Node.js App"
# 3. Click en "Create Application"
# 4. Rellenar:
#    - Application root: /home/usuario/public_html/cafm-gmao
#    - Application URL: tu-dominio.com
#    - Application startup file: dist/main.js
#    - Node.js version: 18+

# 5. Click "Create"
# 6. Anota el puerto asignado (ej: 12345)
```

### 14.4 Configurar Dominio

```bash
# cPanel automáticamente:
# 1. Crea reverse proxy
# 2. Configura SSL automático (Let's Encrypt)
# 3. Enruta tu-dominio.com → localhost:12345
```

### 14.5 Ejecutar Migraciones en cPanel

```bash
# 1. Acceder a Terminal en cPanel (si está disponible)
# 2. O usar "Run NPM Install" button en Node.js App

cd /home/usuario/public_html/cafm-gmao
npm run migrate
npm run seed
```

### 14.6 Verificar Funcionamiento

```bash
# Acceder a:
# https://tu-dominio.com
# https://tu-dominio.com/api/health

# Ver logs:
# En cPanel > Node.js App > View Logs
```

---

## 15. DESPLIEGUE EN VPS SENCILLO

### 15.1 Preparar VPS (Ubuntu 20.04+)

```bash
# 1. SSH al VPS
ssh root@tu-vps-ip

# 2. Actualizar sistema
apt-get update
apt-get upgrade -y

# 3. Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt-get install -y nodejs

# 4. Instalar PostgreSQL
apt-get install -y postgresql postgresql-contrib

# 5. Instalar Redis
apt-get install -y redis-server

# 6. Instalar Nginx (reverse proxy)
apt-get install -y nginx

# 7. Instalar PM2 globalmente
npm install -g pm2

# 8. Instalar Git
apt-get install -y git
```

### 15.2 Configurar PostgreSQL

```bash
# Acceder a PostgreSQL
sudo -u postgres psql

# Crear BD y usuario
CREATE DATABASE cafm_production;
CREATE USER cafm_user WITH PASSWORD 'tu_contraseña_ultra_segura';
ALTER ROLE cafm_user SET client_encoding TO 'utf8';
ALTER ROLE cafm_user SET default_transaction_isolation TO 'read committed';
GRANT ALL PRIVILEGES ON DATABASE cafm_production TO cafm_user;
\c cafm_production
GRANT SCHEMA public TO cafm_user;
\q
```

### 15.3 Configurar Redis

```bash
# Iniciar Redis
systemctl start redis-server
systemctl enable redis-server

# Verificar
redis-cli ping  # Debería devolver PONG
```

### 15.4 Clonar y Desplegar Proyecto

```bash
# 1. Crear directorio
mkdir -p /var/www/cafm-app
cd /var/www/cafm-app

# 2. Clonar repositorio
git clone https://github.com/tu-usuario/cafm-gmao.git .

# 3. Instalar dependencias
npm install --production

# 4. Compilar
npm run build

# 5. Crear archivo .env.production
cat > .env.production << EOF
NODE_ENV=production
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cafm_production
DB_USER=cafm_user
DB_PASSWORD=tu_contraseña_ultra_segura
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=tu_jwt_secret_super_seguro
MAIL_DRIVER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=tu-email@gmail.com
MAIL_PASSWORD=tu-app-password
MAIL_FROM=noreply@tu-dominio.com
GCS_PROJECT_ID=tu-proyecto-gcs
GCS_BUCKET_NAME=cafm-production
GCS_KEY_FILE=/var/www/cafm-app/gcs-key.json
EOF

# 6. Subir archivo de credenciales GCS
# Copiar gcs-key.json a /var/www/cafm-app/

# 7. Ejecutar migraciones
npm run migrate
npm run seed
```

### 15.5 Configurar PM2

```bash
# Ver archivo pm2.config.js en sección siguiente
# Iniciar con PM2
pm2 start pm2.config.js

# Guardar configuración
pm2 save

# Configurar PM2 para reinicio automático
pm2 startup

# Verificar que está corriendo
pm2 status
pm2 logs cafm-app
```

### 15.6 Configurar Nginx

```nginx
# Archivo: /etc/nginx/sites-available/cafm-app

upstream cafm_backend {
  server 127.0.0.1:3000;
}

server {
  listen 80;
  listen [::]:80;
  server_name tu-dominio.com www.tu-dominio.com;

  # Redirigir HTTP a HTTPS
  return 301 https://$server_name$request_uri;
}

server {
  listen 443 ssl http2;
  listen [::]:443 ssl http2;
  server_name tu-dominio.com www.tu-dominio.com;

  # Certificados SSL (Let's Encrypt)
  ssl_certificate /etc/letsencrypt/live/tu-dominio.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/tu-dominio.com/privkey.pem;

  # Configuración SSL
  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_ciphers HIGH:!aNULL:!MD5;
  ssl_prefer_server_ciphers on;

  # Logs
  access_log /var/log/nginx/cafm-access.log;
  error_log /var/log/nginx/cafm-error.log;

  # Proxy a Node.js
  location / {
    proxy_pass http://cafm_backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  # WebSockets
  location /socket.io {
    proxy_pass http://cafm_backend/socket.io;
    proxy_http_version 1.1;
    proxy_buffering off;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "Upgrade";
    proxy_set_header Host $host;
  }

  # Archivos estáticos (si aplica)
  location /static {
    alias /var/www/cafm-app/dist/static;
    expires 30d;
  }
}
```

### 15.7 Habilitar Sitio y Certificado SSL

```bash
# Crear enlace simbólico
ln -s /etc/nginx/sites-available/cafm-app /etc/nginx/sites-enabled/

# Verificar sintaxis nginx
nginx -t

# Reiniciar nginx
systemctl restart nginx

# Instalar Certbot (Let's Encrypt)
apt-get install -y certbot python3-certbot-nginx

# Obtener certificado SSL
certbot certonly --nginx -d tu-dominio.com -d www.tu-dominio.com

# Auto-renovación
systemctl enable certbot.timer
systemctl start certbot.timer
```

---

## 16. PM2: GESTOR DE PROCESOS

### 16.1 Archivo: `pm2.config.js`

```javascript
module.exports = {
  apps: [
    {
      name: 'cafm-app',
      script: './dist/main.js',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      // Cluster mode (múltiples instancias)
      instances: 2,
      exec_mode: 'cluster',
      
      // Reinicio automático
      watch: false,
      max_memory_restart: '512M',
      
      // Logs
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      
      // Reintentos
      max_restarts: 10,
      min_uptime: '10s',
    },
  ],

  // Deploy configuration
  deploy: {
    production: {
      user: 'root',
      host: 'tu-vps-ip',
      key: '~/.ssh/id_rsa',
      ref: 'origin/main',
      repo: 'https://github.com/tu-usuario/cafm-gmao.git',
      path: '/var/www/cafm-app',
      'post-deploy':
        'npm install --production && npm run build && pm2 reload pm2.config.js --env production',
    },
  },
};
```

### 16.2 Comandos PM2 Útiles

```bash
# Iniciar aplicación
pm2 start pm2.config.js

# Ver estado
pm2 status
pm2 monit

# Ver logs
pm2 logs cafm-app
pm2 logs cafm-app --lines 100

# Restart
pm2 restart cafm-app

# Detener
pm2 stop cafm-app

# Eliminar
pm2 delete cafm-app

# Guardar procesos
pm2 save

# Restaurar en startup
pm2 resurrect

# Startup hook
pm2 startup
pm2 save
```

---

## 17. CI/CD PIPELINE SIMPLE

### 17.1 GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml

name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm install

      - name: Run linter
        run: npm run lint

      - name: Build
        run: npm run build

      - name: Run tests
        run: npm run test

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: success()

    steps:
      - uses: actions/checkout@v3

      - name: Deploy via SSH
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /var/www/cafm-app
            git pull origin main
            npm install --production
            npm run build
            npm run migrate
            pm2 reload cafm-app

      - name: Notify Slack
        if: success()
        uses: slackapi/slack-github-action@v1
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "✅ Despliegue a producción exitoso"
            }
```

### 17.2 Script Deploy Manual

```bash
#!/bin/bash
# scripts/deploy.sh

set -e

HOST=$1
USER=$2

if [ -z "$HOST" ] || [ -z "$USER" ]; then
  echo "Uso: ./deploy.sh <host> <user>"
  exit 1
fi

echo "🚀 Iniciando despliegue a $HOST..."

ssh $USER@$HOST << 'EOF'
  cd /var/www/cafm-app
  
  echo "📥 Descargando cambios..."
  git pull origin main
  
  echo "📦 Instalando dependencias..."
  npm install --production
  
  echo "🔨 Compilando..."
  npm run build
  
  echo "🗄️ Ejecutando migraciones..."
  npm run migrate
  
  echo "🔄 Reiniciando aplicación..."
  pm2 reload cafm-app
  
  echo "✅ Despliegue completado"
EOF
```

---

## 18. MONITOREO Y LOGS

### 18.1 Configuración de Logs (Winston)

```typescript
// src/config/logger.config.ts

import * as winston from 'winston';
import * as path from 'path';

export const createLogger = () => {
  return winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
      winston.format.json(),
    ),
    defaultMeta: { service: 'cafm-api' },
    transports: [
      // Logs de error
      new winston.transports.File({
        filename: path.join(process.cwd(), 'logs/error.log'),
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 10,
      }),

      // Todos los logs
      new winston.transports.File({
        filename: path.join(process.cwd(), 'logs/combined.log'),
        maxsize: 5242880,
        maxFiles: 10,
      }),

      // Consola en desarrollo
      ...(process.env.NODE_ENV !== 'production'
        ? [
            new winston.transports.Console({
              format: winston.format.combine(
                winston.format.colorize(),
                winston.format.printf(({ timestamp, level, message }) => {
                  return `${timestamp} [${level}]: ${message}`;
                }),
              ),
            }),
          ]
        : []),
    ],
  });
};
```

### 18.2 Health Check Endpoint

```typescript
// src/common/health.controller.ts

import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(
    private dataSource: DataSource,
    private redis: Redis,
  ) {}

  @Get()
  async health() {
    try {
      // Verificar BD
      await this.dataSource.query('SELECT 1');

      // Verificar Redis
      await this.redis.ping();

      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: 'connected',
        redis: 'connected',
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message,
      };
    }
  }
}
```

### 18.3 Monitoreo con PM2

```bash
# Ver dashboard en tiempo real
pm2 monit

# Ver detalles de proceso
pm2 info cafm-app

# Ver logs en vivo
pm2 logs cafm-app --follow

# Guardar logs
pm2 logs cafm-app > logs-full.txt
```

---

## 19. BACKUP Y RECUPERACIÓN

### 19.1 Script Backup Automático

```bash
#!/bin/bash
# scripts/backup.sh

BACKUP_DIR="/var/backups/cafm"
DB_NAME="cafm_production"
DB_USER="cafm_user"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/cafm_$TIMESTAMP.sql.gz"

# Crear directorio si no existe
mkdir -p $BACKUP_DIR

# Realizar backup
PGPASSWORD=$DB_PASSWORD pg_dump \
  -h localhost \
  -U $DB_USER \
  -d $DB_NAME | gzip > $BACKUP_FILE

echo "✅ Backup completado: $BACKUP_FILE"

# Mantener solo últimos 7 días
find $BACKUP_DIR -name "cafm_*.sql.gz" -mtime +7 -delete

# Opcional: Subir a Google Cloud Storage
# gsutil cp $BACKUP_FILE gs://cafm-backups/

echo "✅ Backup subido a Google Cloud Storage"
```

### 19.2 Cron para Backups Automáticos

```bash
# Editar crontab
crontab -e

# Añadir línea (backup diariamente a las 2 AM)
0 2 * * * /var/www/cafm-app/scripts/backup.sh >> /var/log/cafm-backup.log 2>&1
```

### 19.3 Restaurar Backup

```bash
#!/bin/bash
# scripts/restore-db.sh

BACKUP_FILE=$1

if [ -z "$BACKUP_FILE" ]; then
  echo "Uso: ./restore-db.sh <backup-file.sql.gz>"
  exit 1
fi

echo "Restaurando desde: $BACKUP_FILE"

PGPASSWORD=$DB_PASSWORD gunzip -c $BACKUP_FILE | \
  psql -h localhost -U $DB_USER -d cafm_production

echo "✅ Base de datos restaurada"
```

---

## 20. ROADMAP DE IMPLEMENTACIÓN

### FASE 1: MVP (Semanas 1-8)
- ✅ Autenticación y gestión de usuarios
- ✅ Gestión básica de activos
- ✅ Órdenes de trabajo (correctivas)
- ✅ Panel web básico
- ✅ App móvil básica
- ✅ Email notifications

### FASE 2: Funcionalidades Avanzadas (Semanas 9-16)
- ✅ Mantenimiento preventivo automático
- ✅ Gestión de inventario
- ✅ Módulo de limpieza
- ✅ Reportes y dashboards

### FASE 3: Escalabilidad (Semanas 17-24)
- ✅ Multi-tenancy
- ✅ IoT integrations
- ✅ Mantenimiento predictivo
- ✅ Mobile app nativa (iOS)

### FASE 4: Optimización y Mantenimiento
- ✅ Performance tuning
- ✅ Security audit
- ✅ Disaster recovery
- ✅ Soporte 24/7

---

## CHECKLIST FINAL - ANTES DE PRODUCCIÓN

### Configuración
- [ ] `.env.production` con todos los valores correctos
- [ ] SSL/TLS configurado (Let's Encrypt)
- [ ] Dominio apuntando a servidor
- [ ] Email configurado correctamente
- [ ] Google Cloud Storage credentials configuradas
- [ ] Backups automáticos programados
- [ ] PM2 configurado para auto-restart

### Seguridad
- [ ] JWT_SECRET es único y fuerte
- [ ] DB_PASSWORD es fuerte
- [ ] Cors configurado correctamente
- [ ] Rate limiting activado
- [ ] SQL injection prevention (TypeORM)
- [ ] XSS protection headers

### Testing
- [ ] Pruebas unitarias pasadas
- [ ] Pruebas de integración pasadas
- [ ] Health check endpoint funciona
- [ ] Login funciona correctamente
- [ ] Crear OT funciona
- [ ] Email se envía correctamente

### Monitoreo
- [ ] PM2 monitoreo configurado
- [ ] Logs siendo guardados
- [ ] Backup automático comprobado
- [ ] Health checks configurados
- [ ] Alertas configuradas

---

## RESUMEN: DESARROLLO → PRODUCCIÓN

```
DESARROLLO (Laragon)
├─ npm run dev
├─ http://localhost:5173 (Frontend)
├─ http://localhost:3000 (Backend)
└─ PostgreSQL/Redis locales

                    ↓↓↓ GIT PUSH ↓↓↓

PRODUCCIÓN (VPS/cPanel)
├─ npm run build
├─ npm run migrate
├─ pm2 start pm2.config.js
├─ https://tu-dominio.com (Nginx proxy)
├─ PostgreSQL/Redis en VPS
└─ Backups automáticos diarios
```

---

## TECNOLOGÍAS CLAVE

| Componente | Tecnología | Alternativa |
|-----------|-----------|-----------|
| Backend | NestJS + Express | Fastify |
| BD | PostgreSQL | MySQL |
| Caché | Redis | Memcached |
| Storage | Google Cloud Storage | AWS S3 |
| Email | SendGrid / Nodemailer | AWS SES |
| Procesos | PM2 | Supervisor |
| Proxy | Nginx | Apache |
| SSL | Let's Encrypt | Certbot |

---

## CONTACTO Y SOPORTE

Para preguntas técnicas:
- Documentación: `/docs`
- Issues: GitHub Issues
- Email: soporte@tu-dominio.com

---

**¡Proyecto listo para desarrollar y desplegar! 🚀**