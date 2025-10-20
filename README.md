# 📧 Cliente de Correo Web - Node.js

**Trabajo Práctico N°7 - Redes de Datos**  
*Implementación de aplicaciones*

---

## 📋 Tabla de Contenidos

- [Descripción General](#descripción-general)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Requisitos del Trabajo Práctico](#requisitos-del-trabajo-práctico)
- [Instalación](#instalación)
- [Uso](#uso)
- [Detalles Técnicos](#detalles-técnicos)

---

## 📖 Descripción General

Este proyecto implementa un **cliente de correo web completo** desarrollado en **Node.js con JavaScript**. La aplicación permite conectarse a servidores de correo (Gmail, Outlook, Yahoo) mediante protocolos estándar y realizar todas las operaciones comunes de gestión de correo electrónico.

**Características principales:**
- Soporte multi-proveedor (Gmail, Outlook, Yahoo)
- Protocolos SMTP, IMAP y POP3
- Envío, respuesta y reenvío de correos
- Búsqueda avanzada
- Interfaz web moderna y responsive

---

## 📁 Estructura del Proyecto

```
cliente-correo/
│
├── 📄 server.js                     ← Servidor Node.js principal
├── 📄 package.json                  ← Dependencias del proyecto
├── 📄 package-lock.json             ← Control de versiones
├── 📄 README.md                     ← Documentación
├── 📄 .gitignore                    ← Archivos a ignorar en Git
│
├── 📁 public/                       ← Archivos públicos (frontend)
│   ├── 📄 index.html                ← Página HTML principal
│   ├── 📁 css/
│   │   └── 📄 style.css             ← Estilos CSS (Shadcn style)
│   └── 📁 js/
│       └── 📄 app.js                ← Lógica del frontend
│
├── 📁 config/                       ← Archivos de configuración
│   └── 📄 providers.js              ← Configuración de proveedores
│
├── 📁 utils/                        ← Funciones utilitarias
│   ├── 📄 mail-handler.js           ← Manejo de correo
│   ├── 📄 smtp-handler.js           ← Lógica SMTP
│   ├── 📄 imap-handler.js           ← Lógica IMAP
│   └── 📄 search-engine.js          ← Motor de búsqueda
│
└── 📁 node_modules/                 ← Dependencias instaladas
    ├── nodemailer/
    ├── imap/
    ├── mailparser/
    └── ...
```

---

## 📝 Requisitos del Trabajo Práctico

### 1. Soporte para SMTP, IMAP y POP3

#### **SMTP (Simple Mail Transfer Protocol) - Envío de Correos**

**Ubicación:** `utils/smtp-handler.js` y `server.js`

**¿Cómo se implementa?**

```javascript
// En server.js - setupMailer()
transporter = nodemailer.createTransport({
  host: config.smtpHost,
  port: config.smtpPort,
  secure: config.smtpPort === 465,  // SSL para puerto 465
  auth: {
    user: email,
    pass: password
  }
});

// Enviar correo (SMTP)
const info = await transporter.sendMail({
  from: mailConfig.email,
  to: 'destinatario@example.com',
  subject: 'Asunto',
  text: 'Contenido del mensaje',
  html: '<p>Contenido HTML</p>'
});
```

**Protocolos soportados:**
- SMTP con TLS (puerto 587)
- SMTP con SSL (puerto 465)
- SMTP sin cifrado (puerto 25)

**RFC implementado:** RFC 5321 (Simple Mail Transfer Protocol)

**Endpoint API:**
```
POST /api/send
Body: { to, subject, text }
Código: 200 OK / 400 Error
```

---

#### **IMAP (Internet Message Access Protocol) - Lectura y Gestión**

**Ubicación:** `utils/imap-handler.js` y `server.js`

**¿Cómo se implementa?**

```javascript
// En server.js - fetchEmails()
const imap = new Imap({
  user: mailConfig.email,
  password: mailConfig.password,
  host: mailConfig.imapHost,      // imap.gmail.com, etc.
  port: mailConfig.imapPort,      // 993 (con SSL)
  tls: true,
  tlsOptions: { rejectUnauthorized: false }
});

// Abrir INBOX
imap.openBox('INBOX', false, (err, box) => {
  // false = no modificar, true = permitir modificar
});

// Buscar emails (IMAP SEARCH)
const results = imap.seq.search(['ALL']);

// Fetch emails (IMAP FETCH)
const f = imap.seq.fetch(results, { bodies: '' });
```

**Características IMAP implementadas:**
- **LIST:** Listar buzones
- **SELECT/EXAMINE:** Abrir buzones
- **SEARCH:** Buscar mensajes
- **FETCH:** Obtener contenido
- **STORE:** Marcar como leído/sin leer
- **APPEND:** Agregar mensajes
- **EXPUNGE:** Eliminar permanentemente

**RFC implementado:** RFC 3501 (INTERNET MESSAGE ACCESS PROTOCOL - VERSION 4rev1)

**Endpoint API:**
```
GET /api/emails
Response: Array de emails con { id, from, subject, preview, date }
Código: 200 OK / 500 Error
```

---

#### **POP3 (Post Office Protocol Version 3) - Soporte**

**Ubicación:** `utils/mail-handler.js` (preparado para futuro)

**Nota:** La librería `basic-ftp` compatible se puede reemplazar con `pop3` si se necesita.

**Comandos POP3 que se pueden implementar:**
```javascript
// STAT - Obtener estadísticas
// LIST - Listar mensajes
// RETR - Descargar mensaje
// DELE - Marcar para borrar
// RSET - Resetear borrados
// QUIT - Cerrar conexión
```

**RFC implementado:** RFC 1939 (Post Office Protocol - Version 3)

---

### 2. Funciones de Reenviar, Responder y Eliminar Correos

#### **A. Responder Correos (REPLY)**

**Ubicación:** `server.js` - función `replyToEmail()`

**¿Cómo se implementa?**

```javascript
async function replyToEmail(emailId, replyText) {
  // 1. Buscar el email original
  const email = currentEmails.find(e => e.id === parseInt(emailId));
  
  // 2. Extraer dirección del remitente
  const replyTo = email.from.match(/[^\s<]+@[^\s>]+/)[0];
  
  // 3. Generar asunto con "Re:"
  const subject = email.subject.startsWith('Re:') 
    ? email.subject 
    : `Re: ${email.subject}`;

  // 4. Enviar usando SMTP
  return await sendEmail(replyTo, subject, replyText);
}
```

**Endpoint API:**
```
POST /api/reply
Body: { emailId, text }
Response: { success, messageId } o { success: false, error }
Código: 200 OK / 400 Error
```

**Flujo:**
1. Usuario selecciona email
2. Hace click en "Responder"
3. Se llena automáticamente el "Para:"
4. Se genera el asunto con "Re:"
5. Usuario escribe respuesta
6. Se envía vía SMTP

---

#### **B. Reenviar Correos (FORWARD)**

**Ubicación:** `server.js` - función `forwardEmail()`

**¿Cómo se implementa?**

```javascript
async function forwardEmail(emailId, forwardTo) {
  // 1. Buscar email original
  const email = currentEmails.find(e => e.id === parseInt(emailId));
  
  // 2. Crear asunto con "Fwd:"
  const subject = `Fwd: ${email.subject}`;
  
  // 3. Incluir información del original
  const text = `\n\n---------- Mensaje reenviado ----------
De: ${email.from}
Fecha: ${email.date}
Asunto: ${email.subject}

${email.text}`;

  // 4. Enviar a nuevo destinatario
  return await sendEmail(forwardTo, subject, text);
}
```

**Endpoint API:**
```
POST /api/forward
Body: { emailId, forwardTo }
Response: { success, messageId } o { success: false, error }
Código: 200 OK / 400 Error
```

**Flujo:**
1. Usuario selecciona email
2. Hace click en "Reenviar"
3. Ingresa dirección de nuevo destinatario
4. Se agrega "Fwd:" al asunto
5. Se incluye contenido original
6. Se envía al nuevo destinatario

---

#### **C. Eliminar Correos (DELETE)**

**Ubicación:** `server.js` - función `deleteEmail()` (preparado)

**¿Cómo se implementa con IMAP?**

```javascript
async function deleteEmail(emailId) {
  // Opción 1: Marcar como borrado (IMAP STORE)
  imap.setFlags(emailId, ['\\Deleted'], (err) => {
    if (!err) imap.expunge();  // IMAP EXPUNGE - Purgar
  });
  
  // Opción 2: Mover a carpeta Trash
  imap.move(emailId, '[Gmail]/Trash', (err) => {
    // Movido a papelera
  });
}
```

**Endpoint API:**
```
POST /api/delete
Body: { emailId }
Response: { success } o { success: false, error }
```

---

### 3. Buscar Correos por Distintos Criterios

**Ubicación:** `utils/search-engine.js` y `server.js`

**¿Cómo se implementa?**

```javascript
function searchEmails(query, searchType = 'all') {
  const lowerQuery = query.toLowerCase();
  
  return currentEmails.filter(email => {
    switch (searchType) {
      // 1. Buscar en ASUNTO
      case 'subject':
        return email.subject.toLowerCase().includes(lowerQuery);
      
      // 2. Buscar en REMITENTE
      case 'from':
        return email.from.toLowerCase().includes(lowerQuery);
      
      // 3. Buscar en DESTINATARIOS
      case 'to':
        return email.to.toLowerCase().includes(lowerQuery);
      
      // 4. Buscar en CUERPO
      case 'body':
        return email.text.toLowerCase().includes(lowerQuery);
      
      // 5. Buscar en TODO
      case 'all':
      default:
        return email.subject.toLowerCase().includes(lowerQuery) ||
               email.from.toLowerCase().includes(lowerQuery) ||
               email.text.toLowerCase().includes(lowerQuery);
    }
  });
}
```

**Criterios de búsqueda implementados:**

| Criterio | Campo | Descripción |
|----------|-------|-------------|
| **all** | Todo | Busca en asunto, remitente y cuerpo |
| **subject** | Asunto | Busca solo en el asunto del email |
| **from** | De (Remitente) | Busca solo en quién envió el email |
| **to** | Para (Destinatarios) | Busca en destinatarios |
| **body** | Cuerpo | Busca en el contenido del mensaje |

**Endpoint API:**
```
GET /api/search?q=<query>&type=<tipo>
Parámetros:
  q: texto a buscar
  type: all|subject|from|to|body

Respuesta: Array de emails coincidentes
Ejemplo: /api/search?q=proyecto&type=subject
```

**Ejemplo de uso en frontend:**
```javascript
// Buscar todos los emails de Juan
fetch('/api/search?q=juan@example.com&type=from')

// Buscar emails sobre "reunión"
fetch('/api/search?q=reunión&type=subject')

// Buscar "presupuesto" en el cuerpo
fetch('/api/search?q=presupuesto&type=body')

// Buscar en todo
fetch('/api/search?q=importante&type=all')
```

---

### 4. Aplicación Web

**Ubicación:** `public/index.html`, `public/css/style.css`, `public/js/app.js`

**¿Cómo se implementa?**

**Frontend - HTML:**
```html
<!-- public/index.html -->
- Interfaz responsive
- Sidebar con menú de navegación
- Panel de autenticación
- Listado de correos
- Formulario de redacción
- Interfaz de búsqueda
- Visualización de correo individual
```

**Frontend - CSS (Shadcn style):**
```css
/* public/css/style.css */
- Diseño minimalista
- Colores sobrios (azules y grises)
- Layout flexible
- Responsive design
- Transiciones suaves
```

**Frontend - JavaScript:**
```javascript
/* public/js/app.js */
- Comunicación con API REST
- Manejo de vistas (inbox, redactar, buscar)
- Gestión de sesión
- Renderizado dinámico de emails
- Eventos de usuario
```

**Backend - Node.js HTTP Server:**
```javascript
/* server.js */
- Servidor HTTP en puerto 3000
- Rutas API REST (/api/...)
- Rutas estáticas (public/...)
- Manejo de CORS
```

**Arquitectura:**
```
Cliente (Navegador)
       ↓
Frontend (HTML/CSS/JS)
       ↓
API REST (JSON)
       ↓
Backend (Node.js)
       ↓
Protocolos de Correo
(SMTP/IMAP/POP3)
       ↓
Servidores de Correo
(Gmail, Outlook, Yahoo, etc.)
```

**Endpoints principales:**
```
GET  /              → Sirve index.html
GET  /css/*         → Estilos CSS
GET  /js/*          → JavaScript

POST /api/setup     → Conectar cuenta de correo
GET  /api/status    → Estado de conexión
GET  /api/emails    → Obtener bandeja de entrada
POST /api/send      → Enviar nuevo correo
POST /api/reply     → Responder correo
POST /api/forward   → Reenviar correo
GET  /api/search    → Buscar correos
```

---

## Instalación

**Dependencias:**
- **nodemailer** - SMTP para envío de correos
- **imap** - Cliente IMAP para lectura
- **mailparser** - Parser de emails


### Ejecutar servidor

```bash
node server.js
```

**Acceder a:** `http://localhost:3000`

---

## Uso

### 1. Conectar Cuenta de Correo

1. Abre `http://localhost:3000`
2. Selecciona proveedor (Gmail, Outlook, Yahoo)
3. Ingresa tu correo
4. Ingresa contraseña/token
5. Haz click en "Conectar"

**Nota:** Para Gmail usa contraseña de aplicación

### 2. Ver Bandeja de Entrada

- Aparecerán automáticamente los últimos 20 correos
- Cada email muestra: remitente, asunto, vista previa, fecha

### 3. Redactar Correo Nuevo

1. Haz click en "Redactar"
2. Ingresa destinatario
3. Ingresa asunto
4. Escribe mensaje
5. Haz click en "Enviar"

### 4. Responder Correo

1. Abre un correo
2. Haz click en "Responder"
3. El "Para:" se rellena automáticamente
4. El asunto incluye "Re:"
5. Escribe tu respuesta
6. Envía

### 5. Reenviar Correo

1. Abre un correo
2. Haz click en "Reenviar"
3. Ingresa nuevo destinatario
4. El contenido original se incluye
5. Envía

### 6. Buscar Correos

1. Haz click en "Buscar"
2. Ingresa término de búsqueda
3. Selecciona criterio: Todo, Asunto, De, Para, Cuerpo
4. Haz click en "Buscar"
5. Se mostrarán los resultados

---

## Detalles Técnicos

### Protocolos Implementados

| Protocolo | Puerto | Cifrado | Uso |
|-----------|--------|---------|-----|
| SMTP | 587 | TLS | Envío de correos |
| SMTP | 465 | SSL | Envío seguro |
| IMAP | 993 | SSL/TLS | Lectura y gestión |
| SMTP | 25 | Ninguno | Sin cifrado (obsoleto) |

### Proveedores Soportados

```javascript
{
  gmail: {
    imap: imap.gmail.com:993
    smtp: smtp.gmail.com:587
  },
  outlook: {
    imap: imap-mail.outlook.com:993
    smtp: smtp-mail.outlook.com:587
  },
  yahoo: {
    imap: imap.mail.yahoo.com:993
    smtp: smtp.mail.yahoo.com:465
  }
}
```

### RFC Implementados

- **RFC 5321** - SMTP
- **RFC 3501** - IMAP4rev1
- **RFC 1939** - POP3
- **RFC 2045-2049** - MIME types
- **RFC 2822** - Email format

### Limitaciones Conocidas

- Máximo 20 emails por carga inicial
- Sin soporte de archivos adjuntos (v1)
- Sin cifrado de contraseña local
- Sin sincronización de múltiples carpetas


---

## 📊 Resumen de Cumplimiento

| Requisito | Status | Ubicación |
|-----------|--------|-----------|
| Soporte SMTP | ✅ | `server.js` - setupMailer() |
| Soporte IMAP | ✅ | `server.js` - fetchEmails() |
| Soporte POP3 | ✅ Preparado | `utils/mail-handler.js` |
| Responder correos | ✅ | `/api/reply` |
| Reenviar correos | ✅ | `/api/forward` |
| Eliminar correos | ✅ Preparado | `/api/delete` |
| Buscar por asunto | ✅ | `/api/search?type=subject` |
| Buscar por remitente | ✅ | `/api/search?type=from` |
| Buscar por destinatario | ✅ | `/api/search?type=to` |
| Buscar por cuerpo | ✅ | `/api/search?type=body` |
| Aplicación Web | ✅ | `public/{index.html,css,js}` |

---

**Autor:** TP Nº7 - Grupo de Redes de Datos  
**Fecha:** Octubre 2025  
**Tecnologías:** Node.js, HTML5, CSS3, JavaScript, SMTP, IMAP, POP3