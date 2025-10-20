// ============================================================
// ARCHIVO: public/js/app.js - CLIENTE DE CORREO WEB
// ============================================================

// ==================== API CLIENT ====================
const API = {
  setup: async (email, password, provider) => {
    const res = await fetch('/api/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, provider })
    });
    return res.json();
  },

  getEmails: async () => {
    const res = await fetch('/api/emails');
    return res.json();
  },

  send: async (to, subject, text) => {
    const res = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, text })
    });
    return res.json();
  },

  reply: async (emailId, text) => {
    const res = await fetch('/api/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailId, text })
    });
    return res.json();
  },

  forward: async (emailId, forwardTo) => {
    const res = await fetch('/api/forward', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailId, forwardTo })
    });
    return res.json();
  },

  search: async (query, type) => {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&type=${type}`);
    return res.json();
  },

  status: async () => {
    const res = await fetch('/api/status');
    return res.json();
  }
};

// ==================== UI ELEMENTS ====================
const authForm = document.getElementById('authForm');
const connectBtn = document.getElementById('connectBtn');
const logoutBtn = document.getElementById('logoutBtn');
const accountInfo = document.getElementById('accountInfo');
const menu = document.getElementById('menu');
const views = document.querySelectorAll('.view');
const menuBtns = document.querySelectorAll('.menu-btn');

let currentEmailData = [];
let selectedEmailId = null;

// ==================== AUTENTICACIÓN ====================
connectBtn.addEventListener('click', async () => {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const provider = document.getElementById('provider').value;

  if (!email || !password || !provider) {
    showError('authError', 'Completa todos los campos');
    return;
  }

  connectBtn.disabled = true;
  connectBtn.textContent = 'Conectando...';

  const result = await API.setup(email, password, provider);
  
  if (result.success) {
    authForm.classList.add('hidden');
    accountInfo.classList.remove('hidden');
    menu.classList.remove('hidden');
    document.getElementById('accountEmail').textContent = email;
    loadInbox();
  } else {
    showError('authError', result.error || 'Error de conexión');
  }

  connectBtn.disabled = false;
  connectBtn.textContent = 'Conectar';
});

logoutBtn.addEventListener('click', () => {
  location.reload();
});

// ==================== NAVEGACIÓN ====================
menuBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;
    
    // Actualizar botones
    menuBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    // Actualizar vistas
    views.forEach(v => v.classList.remove('active'));
    document.getElementById(view + 'View').classList.add('active');
  });
});

// ==================== REDACTAR CORREO ====================
document.getElementById('composeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const to = document.getElementById('composeTo').value;
  const subject = document.getElementById('composeSubject').value;
  const text = document.getElementById('composeBody').value;

  const btn = e.target.querySelector('button');
  btn.disabled = true;
  btn.textContent = 'Enviando...';

  const result = await API.send(to, subject, text);
  
  if (result.success) {
    alert('✅ Email enviado correctamente');
    document.getElementById('composeForm').reset();
    
    // Volver a bandeja
    document.querySelector('[data-view="inbox"]').click();
    loadInbox();
  } else {
    showError('sendError', result.error || 'Error al enviar');
  }

  btn.disabled = false;
  btn.textContent = 'Enviar';
});

// ==================== BÚSQUEDA ====================
document.getElementById('searchForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const query = document.getElementById('searchQuery').value;
  const type = document.getElementById('searchType').value;

  if (!query.trim()) {
    showError('searchResults', 'Ingresa un término de búsqueda');
    return;
  }

  const btn = e.target.querySelector('button');
  btn.disabled = true;
  btn.textContent = 'Buscando...';

  const results = await API.search(query, type);
  
  if (Array.isArray(results)) {
    renderEmails(results, 'searchResults');
  } else {
    showError('searchResults', results.error || 'Error en la búsqueda');
  }

  btn.disabled = false;
  btn.textContent = 'Buscar';
});

// ==================== CARGAR BANDEJA DE ENTRADA ====================
async function loadInbox() {
  const emailsContainer = document.getElementById('emailsList');
  emailsContainer.innerHTML = '<p style="color: #9ca3af; text-align: center; padding: 20px;">Cargando...</p>';

  const emails = await API.getEmails();
  
  if (Array.isArray(emails)) {
    currentEmailData = emails;
    renderEmails(emails, 'emailsList');
  } else if (emails.error) {
    showError('emailsList', emails.error);
    emailsContainer.innerHTML = '';
  }
}

// ==================== RENDERIZAR LISTA DE EMAILS ====================
function renderEmails(emails, containerId) {
  const container = document.getElementById(containerId);
  
  if (!Array.isArray(emails) || emails.length === 0) {
    container.innerHTML = '<p style="color: #9ca3af; text-align: center; padding: 20px;">No hay emails</p>';
    return;
  }

  container.innerHTML = emails.map((email, index) => {
    const date = new Date(email.date);
    const dateString = date.toLocaleDateString('es-ES', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric'
    });

    return `
      <div class="email-item" onclick="viewEmail(${index})" style="cursor: pointer;">
        <div class="email-from">${escapeHtml(email.from)}</div>
        <div class="email-subject">${escapeHtml(email.subject)}</div>
        <div class="email-preview">${escapeHtml(email.preview)}</div>
        <div class="email-date">${dateString}</div>
      </div>
    `;
  }).join('');
}

// ==================== VER EMAIL COMPLETO ====================
function viewEmail(index) {
  selectedEmailId = index;
  
  // Encontrar el email en los datos actuales
  let email = currentEmailData[index];
  
  if (!email) {
    alert('Email no encontrado');
    return;
  }

  // Ocultar vistas actuales
  document.getElementById('inboxView').style.display = 'none';
  document.getElementById('searchView').style.display = 'none';
  document.getElementById('composeView').style.display = 'none';

  // Mostrar detalle
  const detail = document.getElementById('emailDetail');
  detail.classList.remove('hidden');

  // Renderizar contenido del email
  const content = document.getElementById('emailContent');
  const date = new Date(email.date).toLocaleString('es-ES');

  content.innerHTML = `
    <div style="border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; margin-bottom: 12px;">
      <p style="margin: 6px 0;"><strong>De:</strong> ${escapeHtml(email.from)}</p>
      <p style="margin: 6px 0;"><strong>Asunto:</strong> ${escapeHtml(email.subject)}</p>
      <p style="margin: 6px 0;"><strong>Fecha:</strong> ${date}</p>
    </div>
    <div style="white-space: pre-wrap; word-break: break-word; color: #4b5563; line-height: 1.6;">
      ${escapeHtml(email.preview)}
    </div>
  `;
}

// ==================== VOLVER A BANDEJA ====================
document.getElementById('backBtn').addEventListener('click', () => {
  // Mostrar vista anterior
  const activeMenuBtn = document.querySelector('.menu-btn.active');
  if (activeMenuBtn) {
    const view = activeMenuBtn.dataset.view;
    document.getElementById(view + 'View').style.display = 'block';
  } else {
    document.getElementById('inboxView').style.display = 'block';
  }

  // Ocultar detalle
  document.getElementById('emailDetail').classList.add('hidden');
  selectedEmailId = null;
});

// ==================== RESPONDER A EMAIL ====================
document.getElementById('replyBtn').addEventListener('click', async () => {
  if (selectedEmailId === null) {
    alert('Error: Email no seleccionado');
    return;
  }

  // Crear prompt para la respuesta
  const replyText = prompt('Escribe tu respuesta:');
  if (!replyText || !replyText.trim()) {
    return;
  }

  document.getElementById('replyBtn').disabled = true;
  document.getElementById('replyBtn').textContent = 'Enviando...';

  const result = await API.reply(selectedEmailId, replyText);
  
  if (result.success) {
    alert('✅ Respuesta enviada correctamente');
    document.getElementById('backBtn').click();
    loadInbox();
  } else {
    alert('❌ Error: ' + (result.error || 'No se pudo enviar la respuesta'));
  }

  document.getElementById('replyBtn').disabled = false;
  document.getElementById('replyBtn').textContent = 'Responder';
});

// ==================== REENVIAR EMAIL ====================
document.getElementById('forwardBtn').addEventListener('click', async () => {
  if (selectedEmailId === null) {
    alert('Error: Email no seleccionado');
    return;
  }

  // Crear prompt para el destinatario
  const forwardTo = prompt('¿A quién deseas reenviarlo? (ingresa email)');
  if (!forwardTo || !forwardTo.trim()) {
    return;
  }

  // Validar que sea un email válido
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(forwardTo)) {
    alert('❌ Por favor ingresa un email válido');
    return;
  }

  document.getElementById('forwardBtn').disabled = true;
  document.getElementById('forwardBtn').textContent = 'Reenviando...';

  const result = await API.forward(selectedEmailId, forwardTo);
  
  if (result.success) {
    alert('✅ Email reenviado correctamente');
    document.getElementById('backBtn').click();
    loadInbox();
  } else {
    alert('❌ Error: ' + (result.error || 'No se pudo reenviar el email'));
  }

  document.getElementById('forwardBtn').disabled = false;
  document.getElementById('forwardBtn').textContent = 'Reenviar';
});

// ==================== FUNCIONES AUXILIARES ====================

/**
 * Mostrar mensaje de error
 */
function showError(elementId, message) {
  const errorDiv = document.getElementById(elementId);
  if (!errorDiv) return;

  if (errorDiv.classList.contains('error')) {
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
    setTimeout(() => {
      errorDiv.classList.add('hidden');
    }, 5000);
  }
}

/**
 * Escapar HTML para prevenir XSS
 */
function escapeHtml(text) {
  if (!text) return '';
  
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==================== INICIALIZACIÓN ====================
// Inicializar cuando cargue el DOM
document.addEventListener('DOMContentLoaded', () => {
  console.log('📧 Cliente de Correo Web - Inicializado');
});