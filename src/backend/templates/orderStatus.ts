export function orderStatusEmail(id: string, status: string, link: string) {
  const messages = new Map([
    ['Confirmed', 'We’ve confirmed your order and will start preparing it.'],
    ['Packed', 'Your order is packed and ready for dispatch.'],
    ['In transit', 'Your order is on its way. Check your order page for tracking details.'],
    ['Delivered', 'Your order has been marked as delivered. Thank you for shopping with us.'],
    ['Cancelled', 'Your order has been cancelled. You can review the details in your account.'],
  ]);
  const message = messages.get(status);
  if (!message) throw new Error('Invalid order status');
  const reference = id.slice(-8).toUpperCase();
  const subject = 'Order #' + reference + ' · ' + status;
  return {
    subject,
    text: subject + '\n' + message + '\nView order: ' + link,
    html: `<div style="background:#faf7f1;padding:24px 12px;font:16px Arial;color:#29251f">
      <div style="max-width:480px;margin:auto;background:white;border:1px solid #eee3cf;border-radius:18px;padding:28px">
        <strong style="color:#906320;letter-spacing:2px;font-size:13px">AB COLLECTIONS</strong>
        <p style="margin:28px 0 6px;color:#706657;font-size:14px">Order #${reference}</p>
        <h1 style="margin:0;font-size:26px">${status}</h1>
        <p style="line-height:1.6;margin:12px 0 24px">${message}</p>
        <a href="${link}" style="display:inline-block;background:#906320;color:white;text-decoration:none;padding:14px 22px;border-radius:10px">View order</a>
      </div></div>`,
  };
}
