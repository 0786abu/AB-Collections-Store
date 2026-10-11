import { LuPlus } from 'react-icons/lu';
import { faqs } from '@/data/faq';
export default function Faq({ items = faqs.slice(0, 3) }: { items?: typeof faqs }) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <details key={item.question} className="faq-item">
          <summary>
            {item.question}
            <LuPlus className="faq-plus gold-text transition-transform" size={18} />
          </summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
