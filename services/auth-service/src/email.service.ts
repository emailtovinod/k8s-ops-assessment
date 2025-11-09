// This is a stubbed service.
// In a real application, you would integrate a service like
// SendGrid, Mailgun, or AWS SES here.

class EmailService {
  async sendVerificationEmail(email: string, token: string) {
    // Simulate sending email
    console.log('================================');
    console.log(`Sending verification email to: ${email}`);
    console.log('Token:', token);
    console.log(`Verification URL: http://localhost:3100/verify-email?token=${token}`);
    console.log('================================');
    // In a real app:
    // await emailProvider.send({
    //   to: email,
    //   from: 'no-reply@k8sassessment.com',
    //   subject: 'Verify your email address',
    //   html: `<p>Click here to verify: <a href="http://localhost:3100/verify-email?token=${token}">Verify</a></p>`
    // });
    return Promise.resolve();
  }

  async sendPasswordResetEmail(email: string, token: string) {
    // Simulate sending email
    console.log('================================');
    console.log(`Sending password reset email to: ${email}`);
    console.log('Token:', token);
    console.log(`Reset URL: http://localhost:3100/reset-password?token=${token}`);
    console.log('================================');
    // In a real app:
    // await emailProvider.send({ ... });
    return Promise.resolve();
  }
}

export const emailService = new EmailService();
