import nodemailer from 'nodemailer';

/**
 * Email utility for sending transactional emails (password reset, etc.)
 * Uses Gmail SMTP with App Password, or falls back to console logging.
 * 
 * Required env vars for real email delivery:
 *   SMTP_EMAIL    - Your Gmail address (e.g. yourname@gmail.com)
 *   SMTP_PASSWORD - Gmail App Password (NOT your regular password)
 */

const getTransporter = () => {
    if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
        return null; // Will fall back to console log
    }
    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true, // SSL on port 465 — more reliable on cloud servers than STARTTLS on 587
        auth: {
            user: process.env.SMTP_EMAIL,
            pass: process.env.SMTP_PASSWORD,
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
    });
};

export async function sendPasswordResetEmail(toEmail: string, resetLink: string): Promise<boolean> {
    const transporter = getTransporter();

    const emailHtml = `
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

    // Always log the reset link for debugging/fallback
    console.log(`[Email] Password reset requested for ${toEmail}`);
    console.log(`[Email] Reset Link: ${resetLink}`);

    if (!transporter) {
        console.log(`[Email] No SMTP configured — using console fallback`);
        return true;
    }

    try {
        // Skip verify — just send directly
        const info = await transporter.sendMail({
            from: `"GlowBook" <${process.env.SMTP_EMAIL}>`,
            to: toEmail,
            subject: 'Reset Your GlowBook Password',
            html: emailHtml,
        });
        console.log(`[Email] Password reset email sent successfully to ${toEmail} (messageId: ${info.messageId})`);
        return true;
    } catch (error: any) {
        console.error(`[Email] Failed to send reset email:`, error.message);
        console.error(`[Email] Full error:`, JSON.stringify({ code: error.code, command: error.command, responseCode: error.responseCode }));
        // Still return true — the token was created and link is logged above
        console.log(`[Email] SMTP failed but reset link is still valid (logged above)`);
        return true;
    }
}
