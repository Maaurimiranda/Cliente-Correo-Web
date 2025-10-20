// Manejador general de correo

module.exports = {
  // Conectar a servidor
  connect: async (config) => { },
  
  // Obtener emails
  fetchEmails: async () => { },
  
  // Enviar email
  send: async (to, subject, text) => { },
  
  // Marcar como leído
  markAsRead: async (emailId) => { },
  
  // Gestión de caché
  cache: {
    emails: [],
    lastUpdate: null
  }
};