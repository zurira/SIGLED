const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT, 10),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function enviarCodigoVerificacion(correo, nombre, codigo) {
  await transporter.sendMail({
    from: `"SecureLegacy SIGLED" <${process.env.EMAIL_USER}>`,
    to: correo,
    subject: 'Código de verificación - SIGLED',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px">
        <h2 style="color:#2563eb;margin-bottom:4px">Verificación de cuenta</h2>
        <p>Hola <strong>${nombre}</strong>,</p>
        <p>Tu código de verificación es:</p>
        <div style="font-size:40px;font-weight:700;letter-spacing:8px;color:#1a1a1a;text-align:center;padding:24px 0">
          ${codigo}
        </div>
        <p style="color:#6b7280;font-size:13px">Este código expira en 10 minutos. Si no solicitaste esto, ignora este correo.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
        <p style="color:#9ca3af;font-size:12px">SIGLED — SecureLegacy Digital</p>
      </div>
    `,
  });
}

async function enviarCodigoRecuperacion(correo, nombre, codigo) {
  await transporter.sendMail({
    from: `"SecureLegacy SIGLED" <${process.env.EMAIL_USER}>`,
    to: correo,
    subject: 'Recuperación de contraseña - SIGLED',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px">
        <h2 style="color:#2563eb;margin-bottom:4px">Recuperación de contraseña</h2>
        <p>Hola <strong>${nombre}</strong>,</p>
        <p>Recibimos una solicitud para restablecer tu contraseña. Usa el siguiente código:</p>
        <div style="font-size:40px;font-weight:700;letter-spacing:8px;color:#1a1a1a;text-align:center;padding:24px 0">
          ${codigo}
        </div>
        <p style="color:#6b7280;font-size:13px">Este código expira en 10 minutos.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
        <p style="color:#9ca3af;font-size:12px">SIGLED — SecureLegacy Digital</p>
      </div>
    `,
  });
}

module.exports = { enviarCodigoVerificacion, enviarCodigoRecuperacion };
