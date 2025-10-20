// Manejador IMAP - Lectura y gestión de correos

const Imap = require('imap');
const { simpleParser } = require('mailparser');

module.exports = {
  // Conectar a IMAP
  connectIMAP: (config) => {
    return new Imap({
      user: config.email,
      password: config.password,
      host: config.imapHost,
      port: config.imapPort,
      tls: true,
      tlsOptions: { rejectUnauthorized: false }
    });
  },

  // Obtener emails de bandeja
  fetchEmails: async (imap, limit = 20) => {
    const emails = [];
    
    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', false, (err, box) => {
        if (err) return reject(err);

        // Buscar últimos emails
        const searchCriteria = ['ALL'];
        const f = imap.seq.search(searchCriteria, (err, results) => {
          if (err) return reject(err);
          if (results.length === 0) {
            imap.end();
            return resolve([]);
          }

          // Obtener últimos N emails
          const f = imap.seq.fetch(
            results.slice(-limit).reverse(),
            { bodies: '' }
          );

          f.on('message', (msg, seqno) => {
            simpleParser(msg, async (err, parsed) => {
              if (err) return;

              emails.push({
                id: seqno,
                from: parsed.from?.text || 'Desconocido',
                to: parsed.to?.text || '',
                subject: parsed.subject || '(sin asunto)',
                text: parsed.text?.substring(0, 500) || '',
                html: parsed.html || '',
                date: parsed.date || new Date(),
                messageId: parsed.messageId,
                inReplyTo: parsed.inReplyTo,
                attachments: parsed.attachments || []
              });

              if (emails.length === results.slice(-limit).length) {
                imap.end();
                resolve(emails);
              }
            });
          });

          f.on('error', reject);
        });
      });
    });
  },

  // Buscar emails (IMAP SEARCH)
  searchIMAP: async (imap, criteria) => {
    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', false, (err, box) => {
        if (err) return reject(err);

        // Criterios IMAP: ALL, UNSEEN, FLAGGED, etc.
        const f = imap.seq.search(criteria, (err, results) => {
          if (err) return reject(err);
          resolve(results);
        });
      });
    });
  },

  // Eliminar email (IMAP DELETE)
  deleteEmail: async (imap, emailId) => {
    return new Promise((resolve, reject) => {
      // Marcar con flag \Deleted
      imap.setFlags(emailId, ['\\Deleted'], (err) => {
        if (err) return reject(err);
        
        // Ejecutar EXPUNGE para purgar
        imap.expunge((err) => {
          if (err) return reject(err);
          resolve(true);
        });
      });
    });
  },

  // Marcar como leído (IMAP STORE)
  markAsRead: async (imap, emailId) => {
    return new Promise((resolve, reject) => {
      imap.setFlags(emailId, ['\\Seen'], (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    });
  },

  // Marcar como sin leer
  markAsUnread: async (imap, emailId) => {
    return new Promise((resolve, reject) => {
      imap.delFlags(emailId, ['\\Seen'], (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    });
  },

  // Agregar bandera (IMAP STORE)
  addFlag: async (imap, emailId, flag) => {
    return new Promise((resolve, reject) => {
      imap.setFlags(emailId, [flag], (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    });
  }
};