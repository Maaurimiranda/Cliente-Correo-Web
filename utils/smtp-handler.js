// Manejador SMTP - Envío de correos

module.exports = {
  // Crear transporter (conexión SMTP)
  setupTransporter: (config) => {
    return nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === 465,
      auth: {
        user: config.email,
        pass: config.password
      }
    });
  },

  // Enviar email
  sendEmail: async (transporter, mailOptions) => {
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  },

  // Verificar conexión
  verifyConnection: async (transporter) => {
    await transporter.verify();
    return true;
  },

  // Enviar respuesta
  sendReply: async (transporter, originalEmail, replyText) => {
    const subject = originalEmail.subject.startsWith('Re:')
      ? originalEmail.subject
      : `Re: ${originalEmail.subject}`;
    
    return await module.exports.sendEmail(transporter, {
      from: originalEmail.to,
      to: originalEmail.from,
      subject: subject,
      text: replyText,
      references: originalEmail.messageId,
      inReplyTo: originalEmail.messageId
    });
  },

  // Reenviar email
  forwardEmail: async (transporter, originalEmail, forwardTo) => {
    const subject = `Fwd: ${originalEmail.subject}`;
    const body = `\n\n---------- Mensaje reenviado ----------
De: ${originalEmail.from}
Fecha: ${originalEmail.date}
Asunto: ${originalEmail.subject}

${originalEmail.text}`;

    return await module.exports.sendEmail(transporter, {
      from: originalEmail.to,
      to: forwardTo,
      subject: subject,
      text: body
    });
  }
};