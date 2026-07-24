// ============================================================
// EmailService — envío de correos transaccionales
// Nodemailer + templates HTML inline para todos los eventos
// ============================================================
const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST,
  port:   parseInt(process.env.EMAIL_PORT, 10),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ─── Layout base compartido ───────────────────────────────────
function layout(contenido) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:0;background:#f9fafb;">
      <div style="background:#0f172a;padding:24px 32px;border-radius:10px 10px 0 0">
        <p style="color:#fff;font-size:18px;font-weight:700;margin:0">
          SecureLegacy <span style="color:#3b82f6">SIGLED</span>
        </p>
      </div>
      <div style="background:#fff;padding:32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 10px 10px">
        ${contenido}
        <hr style="border:none;border-top:1px solid #f1f5f9;margin:28px 0"/>
        <p style="color:#9ca3af;font-size:11px;margin:0">
          SIGLED — SecureLegacy Digital · Este correo fue generado automáticamente, no respondas a este mensaje.
        </p>
      </div>
    </div>
  `;
}

function boton(texto, href) {
  return `
    <a href="${href}" style="display:inline-block;margin-top:20px;padding:12px 24px;
      background:#0052cc;color:#fff;text-decoration:none;border-radius:7px;
      font-weight:600;font-size:14px">${texto}</a>
  `;
}

// ─── Envío genérico (usado por notifService) ──────────────────
async function enviarNotificacion(correo, asunto, html) {
  await transporter.sendMail({
    from: `"SecureLegacy SIGLED" <${process.env.EMAIL_USER}>`,
    to:   correo,
    subject: asunto,
    html,
  });
}

// ─── Templates ───────────────────────────────────────────────

function templateVencimiento(nombre, tituloDoc, fechaVencimiento, diasRestantes, esBorrador = false) {
  const fecha = new Date(fechaVencimiento).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  const notaBorrador = esBorrador ? `
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:10px 14px;margin-top:12px">
      <p style="margin:0;color:#92400e;font-size:13px">
        ⚠️ Este documento está guardado como <strong>borrador</strong>. Recuerda completarlo y publicarlo.
      </p>
    </div>` : '';
  return layout(`
    <h2 style="color:#0f172a;margin-top:0">Documento próximo a vencer</h2>
    <p>Hola <strong>${nombre}</strong>,</p>
    <p>El siguiente documento en tu bóveda vencerá próximamente:</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px 20px;margin:20px 0">
      <p style="margin:0 0 6px 0;font-weight:700;color:#1e293b">${tituloDoc}</p>
      <p style="margin:0;color:#64748b;font-size:13px">Fecha de vencimiento: <strong>${fecha}</strong></p>
      <p style="margin:4px 0 0 0;color:#dc2626;font-size:13px;font-weight:600">
        Vence en ${diasRestantes} día${diasRestantes !== 1 ? 's' : ''}
      </p>
    </div>
    ${notaBorrador}
    <p style="color:#475569;font-size:14px">
      Ingresa a tu bóveda digital para actualizar o renovar este documento antes de que expire.
    </p>
    ${boton('Ir a mi bóveda', process.env.FRONTEND_URL || 'http://localhost:5173/documentos')}
  `);
}

function templateErrorArchivo(nombreArchivo, razonError) {
  return layout(`
    <h2 style="color:#dc2626;margin-top:0">Error al cargar archivo</h2>
    <p>Se detectó un problema al intentar subir el siguiente archivo:</p>
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px 20px;margin:20px 0">
      <p style="margin:0 0 4px 0;font-weight:700;color:#1e293b">${nombreArchivo}</p>
      <p style="margin:0;color:#991b1b;font-size:13px">Error: ${razonError}</p>
    </div>
    <p style="color:#475569;font-size:14px">
      El archivo <strong>no fue almacenado</strong> en tu bóveda. 
      Verifica que sea un archivo PDF, JPG o PNG válido y vuelve a intentarlo.
    </p>
    ${boton('Ir a mis documentos', process.env.FRONTEND_URL || 'http://localhost:5173/documentos')}
  `);
}

function templateAccesoFallido(ip) {
  return layout(`
    <h2 style="color:#dc2626;margin-top:0">Alerta de seguridad</h2>
    <p>Detectamos <strong>3 o más intentos fallidos</strong> de inicio de sesión en tu cuenta:</p>
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px 20px;margin:20px 0">
      <p style="margin:0;color:#991b1b;font-size:13px">IP de origen: <strong>${ip}</strong></p>
    </div>
    <p style="color:#475569;font-size:14px">
      Si no fuiste tú, te recomendamos cambiar tu contraseña de inmediato.
    </p>
    ${boton('Cambiar contraseña', `${process.env.FRONTEND_URL || 'http://localhost:5173'}/recuperar`)}
  `);
}

function templateLiberacion(nombre) {
  return layout(`
    <h2 style="color:#0f172a;margin-top:0">Evento de Liberación confirmado</h2>
    <p>Hola <strong>${nombre}</strong>,</p>
    <p>El <strong>Evento de Liberación</strong> de tu bóveda digital ha sido formalmente confirmado.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px 20px;margin:20px 0">
      <p style="margin:0;color:#166534;font-size:13px">
        Los contactos autorizados en tu Matriz de Permisos recibirán un enlace cifrado 
        para acceder únicamente a los documentos que les asignaste.
      </p>
    </div>
    <p style="color:#475569;font-size:14px">
      Puedes revisar el detalle de accesos otorgados desde tu cuenta.
    </p>
    ${boton('Ver accesos otorgados', `${process.env.FRONTEND_URL || 'http://localhost:5173'}/matriz-permisos`)}
  `);
}

function templateResumenMensual(nombre, docsVencer) {
  return layout(`
    <h2 style="color:#0f172a;margin-top:0">Resumen mensual de tu bóveda</h2>
    <p>Hola <strong>${nombre}</strong>,</p>
    <p>Aquí tienes tu resumen mensual de SIGLED:</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px 20px;margin:20px 0">
      <p style="margin:0;color:#1e293b;font-size:14px">
        📄 <strong>${docsVencer}</strong> documento${docsVencer !== 1 ? 's' : ''} 
        próximo${docsVencer !== 1 ? 's' : ''} a vencer este mes.
      </p>
    </div>
    <p style="color:#475569;font-size:14px">
      Ingresa a tu bóveda para revisar y actualizar tus documentos.
    </p>
    ${boton('Ver mi bóveda', process.env.FRONTEND_URL || 'http://localhost:5173/documentos')}
  `);
}

// ─── Correos existentes (sin cambios) ────────────────────────

async function enviarCodigoVerificacion(correo, nombre, codigo) {
  await transporter.sendMail({
    from: `"SecureLegacy SIGLED" <${process.env.EMAIL_USER}>`,
    to:   correo,
    subject: 'Código de verificación - SIGLED',
    html: layout(`
      <h2 style="color:#0f172a;margin-top:0">Verificación de cuenta</h2>
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Tu código de verificación es:</p>
      <div style="font-size:40px;font-weight:700;letter-spacing:8px;color:#1a1a1a;text-align:center;padding:24px 0">
        ${codigo}
      </div>
      <p style="color:#6b7280;font-size:13px">Este código expira en 10 minutos. Si no solicitaste esto, ignora este correo.</p>
    `),
  });
}

async function enviarCodigoRecuperacion(correo, nombre, codigo) {
  await transporter.sendMail({
    from: `"SecureLegacy SIGLED" <${process.env.EMAIL_USER}>`,
    to:   correo,
    subject: 'Recuperación de contraseña - SIGLED',
    html: layout(`
      <h2 style="color:#0f172a;margin-top:0">Recuperación de contraseña</h2>
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Recibimos una solicitud para restablecer tu contraseña. Usa el siguiente código:</p>
      <div style="font-size:40px;font-weight:700;letter-spacing:8px;color:#1a1a1a;text-align:center;padding:24px 0">
        ${codigo}
      </div>
      <p style="color:#6b7280;font-size:13px">Este código expira en 10 minutos.</p>
    `),
  });
}

module.exports = {
  enviarNotificacion,
  enviarCodigoVerificacion,
  enviarCodigoRecuperacion,
  templateVencimiento,
  templateErrorArchivo,
  templateAccesoFallido,
  templateLiberacion,
  templateResumenMensual,
};
