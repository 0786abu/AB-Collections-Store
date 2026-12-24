export function passwordResetOtpEmail(otp: string) {
  return {
    subject: 'Reset your AB Collections password',
    text: `Your AB Collections password reset code is ${otp}. It expires in 10 minutes. Never share this code. If you did not request a reset, ignore this email; your password has not changed.`,
    html: `<div style="background:#f7f4ee;padding:40px 16px;font-family:Arial,sans-serif;color:#252820"><div style="max-width:520px;margin:auto;background:#fff;border:1px solid #e9dfce;border-radius:20px;padding:36px"><p style="letter-spacing:3px;color:#96713b;font-size:12px">AB COLLECTIONS</p><h1 style="font-size:27px">Let’s get you back in.</h1><p style="line-height:1.7;color:#666">We received a password reset request. Use this code with your new password to secure your account.</p><div style="background:#faf5eb;border-radius:12px;padding:22px;text-align:center;font-size:34px;letter-spacing:9px;font-weight:bold;color:#8b652e">${otp}</div><p style="font-size:13px;line-height:1.7;color:#777">This code expires in <b>10 minutes</b>. Never share it. Resetting your password signs out your existing sessions.</p><hr style="border:0;border-top:1px solid #eee5d8;margin:24px 0"><p style="font-size:11px;color:#888">Didn’t request this? Ignore this email. Your password has not changed.<br>AB Collections · A better everyday.</p></div></div>`,
  };
}
