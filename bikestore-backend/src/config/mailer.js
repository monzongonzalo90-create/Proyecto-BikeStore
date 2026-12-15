import nodemailer from 'nodemailer';

// Envío de código de recuperación de 6 dígitos vía Gmail o modo fallback en consola
export const enviarCodigoRecuperacion = async ({ correoDestino, nombre, codigo }) => {
    const emailUser = process.env.EMAIL_USER?.trim();
    const emailPass = process.env.EMAIL_PASS?.trim();

    if (!emailUser || !emailPass) {
        console.log(
            `[BikeStore Mailer - Modo Fallback] Código de recuperación para ${correoDestino}: ${codigo}`
        );
        return {
            enviadoPorCorreo: false,
            modoFallback: true
        };
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: emailUser,
            pass: emailPass
        }
    });

    await transporter.sendMail({
        from: `"BikeStore Soporte" <${emailUser}>`,
        to: correoDestino,
        subject: 'Código de recuperación de contraseña — BikeStore',
        text: `Hola ${nombre || 'usuario'},\n\nTu código de recuperación de contraseña es: ${codigo}\n\nEste código es válido durante 15 minutos. Si no solicitaste este cambio, ignora este mensaje.\n\nEquipo BikeStore`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1e293b;">
                <h2 style="color: #1d4ed8;">Recuperación de Contraseña — BikeStore</h2>
                <p>Hola <strong>${nombre || 'usuario'}</strong>,</p>
                <p>Recibimos una solicitud para restablecer tu contraseña. Usa el siguiente código numérico de 6 dígitos:</p>
                <div style="margin: 20px 0; padding: 14px; background: #f1f5f9; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0f172a;">
                    ${codigo}
                </div>
                <p>Este código expirará en <strong>15 minutos</strong>.</p>
                <p style="font-size: 13px; color: #64748b;">Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
            </div>
        `
    });

    return {
        enviadoPorCorreo: true,
        modoFallback: false
    };
};
