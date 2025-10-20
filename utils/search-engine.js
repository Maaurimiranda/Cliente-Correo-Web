// Motor de búsqueda de emails en cliente

module.exports = {
  // Buscar por criterio
  search: (emails, query, searchType = 'all') => {
    const lowerQuery = query.toLowerCase();
    
    return emails.filter(email => {
      switch (searchType) {
        // Buscar en ASUNTO
        case 'subject':
          return email.subject.toLowerCase().includes(lowerQuery);
        
        // Buscar en REMITENTE
        case 'from':
          return email.from.toLowerCase().includes(lowerQuery);
        
        // Buscar en DESTINATARIOS
        case 'to':
          return email.to.toLowerCase().includes(lowerQuery);
        
        // Buscar en CUERPO del email
        case 'body':
          return email.text.toLowerCase().includes(lowerQuery);
        
        // Buscar en TODO (por defecto)
        case 'all':
        default:
          return (
            email.subject.toLowerCase().includes(lowerQuery) ||
            email.from.toLowerCase().includes(lowerQuery) ||
            email.to.toLowerCase().includes(lowerQuery) ||
            email.text.toLowerCase().includes(lowerQuery)
          );
      }
    });
  },

  // Buscar por fecha
  searchByDate: (emails, startDate, endDate) => {
    return emails.filter(email => {
      const emailDate = new Date(email.date);
      return emailDate >= startDate && emailDate <= endDate;
    });
  },

  // Buscar no leídos
  searchUnread: (emails) => {
    return emails.filter(email => !email.seen);
  },

  // Buscar con adjuntos
  searchWithAttachments: (emails) => {
    return emails.filter(email => email.attachments && email.attachments.length > 0);
  },

  // Agrupar por remitente
  groupByFrom: (emails) => {
    return emails.reduce((acc, email) => {
      if (!acc[email.from]) {
        acc[email.from] = [];
      }
      acc[email.from].push(email);
      return acc;
    }, {});
  }
};