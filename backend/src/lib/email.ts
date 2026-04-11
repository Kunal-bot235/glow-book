/**
 * Email utility for sending transactional emails (password reset, etc.)
 * 
 * Uses Brevo (Sendinblue) HTTP API — works on Railway/cloud (no SMTP ports needed).
 * Falls back to Gmail SMTP for local dev, then console logging.
 * 
 * Required env vars:
 *   Option 1 (Production — recommended):
 *     BREVO_API_KEY   - From brevo.com → Settings → SMTP & API → API Keys
 *     SENDER_EMAIL    - Your verified sender email on Brevo
 *   
 *   Option 2 (Local dev only):
 *     SMTP_EMAIL      - Gmail address
 *     SMTP_PASSWORD   - Gmail App Password
 */

import nodemailer from 'nodemailer';

console.log('[Email] Module loaded — v3 (Brevo HTTP API + Gmail SMTP fallback)');

const emailHtml = (resetLink: string) => `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px; background: #fff; border-radius: 12px; border: 1px solid #E7E5E4;">
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; width: 48px; height: 48px; background: #B5485B; border-radius: 12px; line-height: 48px; color: white; font-size: 22px; font-weight: 800;">G</div>
        </div>
        <h2 style="font-size: 1.4rem; font-weight: 700; color: #1C1917; text-align: center; margin-bottom: 8px;">Reset Your Password</h2>
        <p style="color: #57534E; font-size: 0.95rem; line-height: 1.6; text-align: center; margin-bottom: 24px;">
            We received a request to reset your GlowBook password. Click the button below to set a new password. This link expires in <strong>1 hour</strong>.
        </p>
        <div style="text-align: center; margin-bottom: 24px;">
            <a href="${resetLink}" style="display: inline-block; background: #B5485B; color: white; padding: 14px 36px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 1rem;">
                Reset Password
            </a>
        </div>
        <p style="color: #A8A29E; font-size: 0.82rem; text-align: center; line-height: 1.5;">
            If you didn't request this, you can safely ignore this email. Your password will remain unchanged.
        </p>
        <hr style="border: none; border-top: 1px solid #E7E5E4; margin: 24px 0;" />
        <p style="color: #A8A29E; font-size: 0.75rem; text-align: center;">
            GlowBook — Book your perfect salon experience
        </p>
    </div>
`;

// ─── Brevo HTTP API (works on Railway / all cloud platforms) ───
async function sendViaBrevo(toEmail: string, resetLink: string): Promise<boolean> {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.SENDER_EMAIL;
    if (!apiKey || !senderEmail) return false;

    console.log(`[Email] Sending via Brevo HTTP API to ${toEmail}...`);

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
            'api-key': apiKey,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        },
        body: JSON.stringify({
            sender: { name: 'GlowBook', email: senderEmail },
            to: [{ email: toEmail }],
            subject: 'Reset Your GlowBook Password',
            htmlContent: emailHtml(resetLink),
        }),
    });

    if (!res.ok) {
        const errBody = await res.text();
        console.error(`[Email] Brevo API error (${res.status}):`, errBody);
        return false;
    }

    // Safely parse response — some Brevo responses may not have JSON body
    let messageId = 'unknown';
    try {
        const data: any = await res.json();
        messageId = data?.messageId || 'sent';
    } catch {
        // Response might be empty or non-JSON — that's OK if status was 2xx
    }
    console.log(`[Email] Brevo sent successfully! MessageId: ${messageId}`);
    return true;
}

// ─── Gmail SMTP fallback (local development only) ───
async function sendViaGmailSmtp(toEmail: string, resetLink: string): Promise<boolean> {
    if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) return false;

    console.log(`[Email] Sending via Gmail SMTP to ${toEmail}...`);

    const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user: process.env.SMTP_EMAIL,
            pass: process.env.SMTP_PASSWORD,
        },
        connectionTimeout: 10000,
        socketTimeout: 15000,
    });

    const info = await transporter.sendMail({
        from: `"GlowBook" <${process.env.SMTP_EMAIL}>`,
        to: toEmail,
        subject: 'Reset Your GlowBook Password',
        html: emailHtml(resetLink),
    });

    console.log(`[Email] Gmail SMTP sent successfully! MessageId: ${info.messageId}`);
    return true;
}

// ─── Main send function (tries providers in order) ───
export async function sendPasswordResetEmail(toEmail: string, resetLink: string): Promise<boolean> {
    console.log(`[Email] Password reset requested for ${toEmail}`);
    console.log(`[Email] Reset Link: ${resetLink}`);

    // 1. Try Brevo HTTP API (production — works on Railway)
    try {
        if (await sendViaBrevo(toEmail, resetLink)) return true;
    } catch (err: any) {
        console.error(`[Email] Brevo failed:`, err.message);
    }

    // 2. Try Gmail SMTP (local dev)
    try {
        if (await sendViaGmailSmtp(toEmail, resetLink)) return true;
    } catch (err: any) {
        console.error(`[Email] Gmail SMTP failed:`, err.message);
    }

    // 3. Console fallback — still return true so user doesn't get stuck
    console.log(`[Email] All providers failed — reset link logged above for manual use`);
    return true;
}
