// Configuración de proveedores de correo

const providers = {
  gmail: {
    name: 'Gmail',
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    secure: true,
    requiresAppPassword: true,
    note: 'Usa contraseña de aplicación'
  },
  
  outlook: {
    name: 'Outlook/Hotmail',
    imapHost: 'imap-mail.outlook.com',
    imapPort: 993,
    smtpHost: 'smtp-mail.outlook.com',
    smtpPort: 587,
    secure: true
  },
  
  yahoo: {
    name: 'Yahoo Mail',
    imapHost: 'imap.mail.yahoo.com',
    imapPort: 993,
    smtpHost: 'smtp.mail.yahoo.com',
    smtpPort: 465,
    secure: true
  }
};