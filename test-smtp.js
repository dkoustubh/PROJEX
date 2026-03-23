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
    debug: true
  });

  try {
    const info = await transporter.sendMail({
      from: '"PROJEX Diagnostics" <atsit17@gmail.com>',
      to: "koustubhdeodhar23@gmail.com",
      subject: "Firewall Diagnostics Test",
      text: "If you receive this, the SMTP is successfully bypassing the firewall.",
    });
    console.log("SUCCESS! Message sent: %s", info.messageId);
  } catch (error) {
    console.error("DIAGNOSTIC ERROR! Firewall or Auth issue detected:");
    console.error(error);
  }
}

testSMTP();
