import nodemailer from 'nodemailer'

export interface SupplierTokenEmailParams {
  vendorName: string
  vendorEmail: string
  token: string
  eventName: string
}

/**
 * Sends the supplier portal link to the vendor by email.
 *
 * Configuration (via environment variables):
 *   SMTP_HOST  — SMTP server hostname (e.g. "smtp.gmail.com")
 *   SMTP_PORT  — SMTP port (default: 587)
 *   SMTP_USER  — SMTP username / sender address
 *   SMTP_PASS  — SMTP password / app token
 *   APP_URL    — Public base URL (e.g. "https://eventflow.app")
 *
 * If SMTP_HOST is not configured the email is logged to console and skipped.
 * This means the application never fails just because email is not configured.
 */
export async function sendSupplierTokenEmail(
  params: SupplierTokenEmailParams
): Promise<void> {
  const { vendorName, vendorEmail, token, eventName } = params

  const host = process.env.SMTP_HOST
  if (!host) {
    console.warn(
      `[email] SMTP_HOST not configured — skipping email to ${vendorEmail} ` +
        `(token: ${token})`
    )
    return
  }

  const appUrl = process.env.APP_URL ?? 'http://localhost:3000'
  const portalUrl = `${appUrl}/supplier/${token}`

  const transporter = nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT ?? '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: vendorEmail,
    subject: `[EventFlow] Envie sua proposta — ${eventName}`,
    text: [
      `Olá ${vendorName},`,
      '',
      `Você foi convidado a enviar uma proposta para o evento "${eventName}".`,
      `Acesse o portal do fornecedor pelo link abaixo:`,
      '',
      portalUrl,
      '',
      'O link é de uso único e exclusivo para você.',
      'Em caso de dúvidas, entre em contato com o organizador do evento.',
    ].join('\n'),
    html: `
      <p>Olá <strong>${vendorName}</strong>,</p>
      <p>Você foi convidado a enviar uma proposta para o evento <strong>${eventName}</strong>.</p>
      <p>Acesse o portal do fornecedor pelo link abaixo:</p>
      <p><a href="${portalUrl}">${portalUrl}</a></p>
      <p>O link é de uso único e exclusivo para você.</p>
    `,
  })
}
