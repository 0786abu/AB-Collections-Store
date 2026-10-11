import { LuShoppingBag, LuTruck, LuCreditCard, LuCheck } from 'react-icons/lu';
export default function CheckoutProgress({ step = 2 }: { step?: number }) {
  return (
    <div className="flex justify-center gap-4 sm:gap-12 py-5 mb-4">
      {[
        { name: 'Your bag', icon: LuShoppingBag },
        { name: 'Delivery', icon: LuTruck },
        { name: 'Confirmation', icon: LuCreditCard },
      ].map((s, i) => (
        <div
          className={`flex items-center gap-2 text-xs ${i + 1 <= step ? 'gold-text font-bold' : 'muted'}`}
          key={s.name}
        >
          <span className={`icon-button small ${i + 1 < step ? 'gold' : ''}`}>
            {i + 1 < step ? <LuCheck size={15} /> : <s.icon size={16} />}
          </span>
          {s.name}
        </div>
      ))}
    </div>
  );
}
