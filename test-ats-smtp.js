const nodemailer = require('nodemailer');

async function testSMTP() {
  console.log("Testing SMTP connection to smtp.gmail.com on port 587...");
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false, 
    auth: {
      user: "atsit17@gmail.com",
      pass: "jkse cgvo adyw zfcn", 
    },
    logger: true,
    debug: false // reduced verbosity
  });

  try {
    const info = await transporter.sendMail({
      from: '"PROJEX Administrator" <atsit17@gmail.com>',
      to: "koustubh.deodhar@ats-group.com",
      subject: "PROJEX: Corporate Domain Exchange Test",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px;">
           <h2 style="color: #0f172a; margin-top: 0;">Corporate Domain Relay Validated</h2>
           <p style="color: #475569; font-size: 15px;">Hello Koustubh,</p>
           <p style="color: #475569; font-size: 15px;">If you are reading this on the ATS Group inbound server, it means the Google Workspace relay correctly penetrated the corporate firewall via <b>atsit17@gmail.com</b>.</p>
           <div style="background-color: #f1f5f9; padding: 12px; border-radius: 8px; margin: 24px 0;">
             <p style="font-size: 18px; font-weight: 700; font-family: monospace; letter-spacing: 4px; color: #3b82f6;">849201</p>
             <p style="font-size: 11px; color: #94a3b8; margin: 0;">(Example Forgot Password OTP format)</p>
           </div>
           <p style="font-size: 12px; color: #94a3b8;">PROJEX Integration Diagnostics System</p>
        </div>
      `,
    });
    console.log("SUCCESS! Corporate payload bridged: %s", info.messageId);
  } catch (error) {
    console.error("DIAGNOSTIC ERROR! Firewall or Auth issue detected:");
    console.error(error);
  }
}

testSMTP();
