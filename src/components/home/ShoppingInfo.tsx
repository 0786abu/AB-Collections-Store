import { LuTruck, LuCreditCard, LuMessagesSquare, LuGift } from 'react-icons/lu';
const info = [
  { icon: LuTruck, title: 'Delivery options', text: 'Choose at checkout' },
  { icon: LuCreditCard, title: 'Payment options', text: 'A simple checkout' },
  { icon: LuMessagesSquare, title: 'Product guidance', text: 'Find the right fit' },
  { icon: LuGift, title: 'Bundle savings', text: 'Pick more, save more' },
];
export default function ShoppingInfo() {
  return (
    <div className="site-container">
      <div className="trust-strip">
        {info.map((i) => (
          <div key={i.title} className="flex items-center justify-center sm:justify-start gap-3">
            <i.icon size={28} className="text-stone-600" />
            <div>
              <b className="text-xs">{i.title}</b>
              <small className="block muted text-[10px] [@media(max-width:767px)]:text-[9px]">{i.text}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
