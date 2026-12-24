export function orderCreatedEmail(id: string, total: number, method: string, link: string) {
  const reference = id.slice(-8).toUpperCase();
  const amount = 'Rs ' + total.toLocaleString('en-PK');
  return {
    subject: 'New order #' + reference + ' | AB Collections',
    text:
      'Order #' +
      reference +
      ' has been confirmed. ' +
      amount +
      ' · ' +
      method +
      '\nView order: ' +
      link,
    html: `<div style="background:#faf7f1;padding:32px;font:16px Arial;color:#29251f"><div style="max-width:520px;margin:auto;background:white;padding:28px;border-radius:18px"><b style="color:#986b24">AB COLLECTIONS</b><h2>New order #${reference}</h2><p>Your store has received a confirmed order.</p><p><strong>${amount}</strong> · ${method}</p><a href="${link}" style="display:inline-block;background:#916322;color:white;text-decoration:none;border-radius:10px;padding:14px 22px">View order</a></div></div>`,
  };
}
