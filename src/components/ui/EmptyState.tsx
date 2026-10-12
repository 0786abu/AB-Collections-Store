import { LuShoppingBag } from 'react-icons/lu';
import Button from './Button';
export default function EmptyState({
  title,
  message,
  href = '/shop',
  label = 'Explore the collection',
  icon,
}: {
  title: string;
  message: string;
  href?: string;
  label?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="empty-state soft-panel">
      <div className="icon-button">{icon ?? <LuShoppingBag size={30} />}</div>
      <h2>{title}</h2>
      <p className="muted my-2!">{message}</p>
      <Button href={href} variant="gold">
        {label}
      </Button>
    </div>
  );
}
