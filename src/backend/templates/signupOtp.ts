export function signupOtpEmail(otp: string) {
  return {
    subject: 'Verify your AB Collections account',
    text: `Welcome to AB Collections. Your verification code is ${otp}. It expires in 10 minutes. Never share this code. If you did not request it, ignore this email.`,
    html: `<div style="background:#f7f4ee;padding:40px 16px;font-family:Arial,sans-serif;color:#252820"><div style="max-width:520px;margin:auto;background:#fff;border:1px solid #e9dfce;border-radius:20px;padding:36px"><p style="letter-spacing:3px;color:#96713b;font-size:12px">AB COLLECTIONS</p><h1 style="font-size:27px">Your essentials. Your account.</h1><p style="line-height:1.7;color:#666">Welcome aboard. Enter this code to verify your email and finish creating your account.</p><div style="background:#faf5eb;border-radius:12px;padding:22px;text-align:center;font-size:34px;letter-spacing:9px;font-weight:bold;color:#8b652e">${otp}</div><p style="font-size:13px;line-height:1.7;color:#777">This code expires in <b>10 minutes</b>. Never share it with anyone. Our team will never ask for your code.</p><hr style="border:0;border-top:1px solid #eee5d8;margin:24px 0"><p style="font-size:11px;color:#888">If you did not create an account, you can safely ignore this email.<br>AB Collections · A better everyday.</p></div></div>`,
  };
}
