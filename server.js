// ============================================================
// ARCHIVO 1: server.js (RAÍZ DEL PROYECTO)
// ============================================================

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// Dependencias de correo
const nodemailer = require('nodemailer');
const Imap = require('imap');
const { simpleParser } = require('mailparser');

// ==================== CONFIGURACIÓN ====================
let mailConfig = {
  email: '',
  provider: '',
  imapHost: '',
  imapPort: 993,
  smtpHost: '',
  smtpPort: 587,
  password: '',
  isConnected: false
};

let transporter = null;
let currentEmails = [];

// Configuración de proveedores
const providers = {
  gmail: {
    name: 'Gmail',
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    note: 'Usar contraseña de aplicación'
  },
  outlook: {
    name: 'Outlook',
    imapHost: 'imap-mail.outlook.com',
    imapPort: 993,
    smtpHost: 'smtp-mail.outlook.com',
    smtpPort: 587
  },
  yahoo: {
    name: 'Yahoo',
    imapHost: 'imap.mail.yahoo.com',
    imapPort: 993,
    smtpHost: 'smtp.mail.yahoo.com',
    smtpPort: 465
  }
};

// ==================== GESTIÓN DE SESIONES ====================
const activeSessions = new Map(); // Guardar sesiones activas

function createSessionKey(email) {
  return Buffer.from(email).toString('base64');
}

function saveSession(email, password, provider) {
  const key = createSessionKey(email);
  activeSessions.set(key, {
    email,
    password,
    provider,
    timestamp: Date.now()
  });
  return key;
}

function getSession(sessionKey) {
  return activeSessions.get(sessionKey);
}

// ==================== FUNCIONES DE CORREO ====================
async function setupMailer(email, password, provider) {
  try {
    const config = providers[provider];
    if (!config) throw new Error('Proveedor no soportado');

    mailConfig.email = email;
    mailConfig.provider = provider;
    mailConfig.password = password;
    mailConfig.imapHost = config.imapHost;
    mailConfig.smtpHost = config.smtpHost;
    mailConfig.imapPort = config.imapPort;
    mailConfig.smtpPort = config.smtpPort;

    // Configurar SMTP
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === 465,
      auth: {
        user: email,
        pass: password
      }
    });

    await transporter.verify();
    mailConfig.isConnected = true;
    
    // Guardar sesión
    const sessionKey = saveSession(email, password, provider);
    
    console.log(`✅ Conectado a ${email}`);
    return { success: true, message: 'Conectado exitosamente', sessionKey };
  } catch (err) {
    console.log(`❌ Error: ${err.message}`);
    mailConfig.isConnected = false;
    return { success: false, error: err.message };
  }
}

async function fetchEmails() {
  return new Promise((resolve, reject) => {
    try {
      currentEmails = [];
      const imap = new Imap({
        user: mailConfig.email,
        password: mailConfig.password,
        host: mailConfig.imapHost,
        port: mailConfig.imapPort,
        tls: true,
        tlsOptions: { rejectUnauthorized: false }
      });

      imap.openBox('INBOX', false, (err, box) => {
        if (err) return reject(err);

        const f = imap.seq.search(['ALL'], (err, results) => {
          if (err) return reject(err);
          if (results.length === 0) {
            imap.end();
            return resolve([]);
          }

          const f = imap.seq.fetch(results.slice(-20).reverse(), { bodies: '' });

          f.on('message', (msg) => {
            simpleParser(msg, async (err, parsed) => {
              if (err) return;

              const from = parsed.from?.text || 'Desconocido';
              const fromEmail = from.match(/[^\s<]+@[^\s>]+/)?.[0] || from;

              currentEmails.push({
                id: currentEmails.length,
                from: from,
                fromEmail: fromEmail,
                to: parsed.to?.text || mailConfig.email,
                subject: parsed.subject || '(sin asunto)',
                text: parsed.text?.substring(0, 500) || '',
                html: parsed.html || '',
                date: parsed.date || new Date(),
                messageId: parsed.messageId,
                full: parsed
              });

              if (currentEmails.length === Math.min(results.length, 20)) {
                imap.end();
                resolve(currentEmails);
              }
            });
          });

          f.on('error', reject);
        });
      });

      imap.openBox('INBOX', false, () => {});
    } catch (err) {
      reject(err);
    }
  });
}

async function sendEmail(to, subject, text) {
  try {
    if (!transporter) throw new Error('No conectado');

    const info = await transporter.sendMail({
      from: mailConfig.email,
      to: to,
      subject: subject,
      text: text,
      html: `<p>${text.replace(/\n/g, '<br>')}</p>`
    });

    console.log(`✅ Email enviado: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.log(`❌ Error al enviar: ${err.message}`);
    return { success: false, error: err.message };
  }
}

async function replyToEmail(emailId, replyText) {
  try {
    const email = currentEmails[emailId];
    if (!email) throw new Error('Email no encontrado');

    const subject = email.subject.startsWith('Re:') 
      ? email.subject 
      : `Re: ${email.subject}`;

    return await sendEmail(email.fromEmail, subject, replyText);
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function forwardEmail(emailId, forwardTo) {
  try {
    const email = currentEmails[emailId];
    if (!email) throw new Error('Email no encontrado');

    const subject = `Fwd: ${email.subject}`;
    const text = `\n\n---------- Mensaje reenviado ----------\nDe: ${email.from}\nFecha: ${email.date}\nAsunto: ${email.subject}\n\n${email.text}`;

    return await sendEmail(forwardTo, subject, text);
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function searchEmails(query, searchType = 'all') {
  const lowerQuery = query.toLowerCase();
  
  return currentEmails.filter(email => {
    switch (searchType) {
      case 'subject':
        return email.subject.toLowerCase().includes(lowerQuery);
      case 'from':
        return email.from.toLowerCase().includes(lowerQuery);
      case 'to':
        return email.to.toLowerCase().includes(lowerQuery);
      case 'body':
        return email.text.toLowerCase().includes(lowerQuery);
      case 'all':
      default:
        return email.subject.toLowerCase().includes(lowerQuery) ||
               email.from.toLowerCase().includes(lowerQuery) ||
               email.text.toLowerCase().includes(lowerQuery);
    }
  });
}

// ==================== SERVIDOR WEB ====================
function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // API: Setup/Conectar
  if (pathname === '/api/setup' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await setupMailer(data.email, data.password, data.provider);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // API: Obtener emails
  if (pathname === '/api/emails' && req.method === 'GET') {
    (async () => {
      try {
        if (!mailConfig.isConnected) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'No conectado' }));
          return;
        }

        await fetchEmails();
        const emailList = currentEmails.map((e, i) => ({
          id: i,
          from: e.from,
          subject: e.subject,
          preview: e.text.substring(0, 150),
          date: e.date
        }));

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(emailList));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    })();
    return;
  }

  // API: Enviar email
  if (pathname === '/api/send' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await sendEmail(data.to, data.subject, data.text);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // API: Responder email
  if (pathname === '/api/reply' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await replyToEmail(data.emailId, data.text);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // API: Reenviar email
  if (pathname === '/api/forward' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const result = await forwardEmail(data.emailId, data.forwardTo);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // API: Buscar emails
  if (pathname === '/api/search' && req.method === 'GET') {
    try {
      const searchQuery = query.q || '';
      const searchType = query.type || 'all';
      const results = searchEmails(searchQuery, searchType);

      const resultList = results.map((e, i) => ({
        id: currentEmails.indexOf(e),
        from: e.from,
        subject: e.subject,
        preview: e.text.substring(0, 150),
        date: e.date
      }));

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(resultList));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // API: Estado
  if (pathname === '/api/status' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      isConnected: mailConfig.isConnected,
      email: mailConfig.email,
      provider: mailConfig.provider,
      emailCount: currentEmails.length
    }));
    return;
  }

  // Archivos estáticos
  if (pathname === '/' || pathname === '/index.html') {
    serveFile(res, path.join(__dirname, 'public', 'index.html'));
    return;
  }

  if (pathname.startsWith('/css/') || pathname.startsWith('/js/')) {
    const filePath = path.join(__dirname, 'public', pathname);
    serveFile(res, filePath);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'No encontrado' }));
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Archivo no encontrado');
      return;
    }

    const ext = path.extname(filePath);
    const contentTypes = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.json': 'application/json'
    };

    res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'text/plain' });
    res.end(data);
  });
}

// ==================== CREAR CARPETAS Y ARCHIVOS ====================
function setupPublicFolder() {
  const publicDir = path.join(__dirname, 'public');
  const cssDir = path.join(publicDir, 'css');
  const jsDir = path.join(publicDir, 'js');

  [publicDir, cssDir, jsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  console.log('✅ Carpetas creadas');
}

// ==================== INICIAR SERVIDOR ====================
const PORT = 3000;
const server = http.createServer(handleRequest);

setupPublicFolder();

server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║              📧 CLIENTE DE CORREO WEB - Node.js               ║
╠════════════════════════════════════════════════════════════════╣
║ 🌐 Servidor escuchando en: http://localhost:${PORT}                 ║
║ 📁 Document Root: public/                                   ║
║ 🔌 SMTP: Activo                                             ║
║ 🔌 IMAP: Activo                                             ║
║ ✉️  Presiona Ctrl+C para detener                            ║
╚════════════════════════════════════════════════════════════════╝
  `);
});

server.on('error', (err) => {
  console.error(`❌ Error del servidor: ${err.message}`);
});

process.on('SIGINT', () => {
  console.log('\n🛑 Servidor detenido');
  process.exit(0);
});