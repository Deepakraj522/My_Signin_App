import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Configure email transporter using Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Send verification email
export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  // Send users to the backend API which handles verification and redirects to frontend
  const apiBaseUrl = process.env.API_BASE_URL || 'http://deepak-1.com:5000';
  const verificationLink = `${apiBaseUrl}/api/verify-email?token=${token}`;

  await transporter.sendMail({
    from: `"MySignIn App" <${process.env.EMAIL_USER}>`,
    to: to,
    subject: 'Verify your email address',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #4CAF50;
            color: white !important;
            text-decoration: none;
            border-radius: 4px;
            margin: 20px 0;
          }
          .footer { margin-top: 30px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Welcome to MySignIn App!</h1>
          <p>Thank you for signing up. Please verify your email address by clicking the button below:</p>

          <a href="${verificationLink}" class="button">Verify Email</a>

          <p>Or copy and paste this link in your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationLink}</p>

          <p><strong>This link expires in 24 hours.</strong></p>

          <div class="footer">
            <p>If you didn't create an account, you can safely ignore this email.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}

// Verify that email configuration is working
export async function verifyEmailConfig(): Promise<boolean> {
  try {
    await transporter.verify();
    console.log('Email configuration is valid');
    return true;
  } catch (error) {
    console.error('Email configuration error:', error);
    return false;
  }
}
