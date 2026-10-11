import Link from 'next/link';
import Brand from './Brand';
import Newsletter from './Newsletter';
const groups = [
  {
    title: 'Shop',
    links: [
      ['All products', '/shop'],
      ['New arrivals', '/shop?collection=new'],
      ['Best sellers', '/shop?collection=best'],
      ['Premium picks', '/shop?collection=premium'],
      ['Offers', '/shop?deals=true'],
    ],
  },
  {
    title: 'Customer care',
    links: [
      ['Help me choose', '/contact'],
      ['FAQs', '/help'],
      ['Track order', '/account/orders'],
      ['Contact us', '/contact'],
    ],
  },
  {
    title: 'Explore',
    links: [
      ['Build a bundle', '/build-a-bundle'],
      ['Our story', '/about'],
      ['Your wishlist', '/wishlist'],
      ['My account', '/account'],
    ],
  },
];
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid gap-7 grid-cols-1 md:grid-cols-[1.3fr_2fr_1.3fr]">
          <div>
            <Brand compact />
            <p className="muted text-xs mt-3 max-w-[220px]">
              Everyday accessories.
              <br />
              Thoughtfully chosen.
            </p>
            <Link className="text-link mt-4 inline-block" href="/contact">
              Let’s find your next essential →
            </Link>
          </div>
          <div className="footer-links grid grid-cols-3 gap-7">
            {groups.map((g) => (
              <div key={g.title}>
                <h4>{g.title}</h4>
                <ul className="space-y-1">
                  {g.links.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Newsletter />
        </div>
        <div className="footer-bottom divider flex justify-between items-center text-[10px] muted mt-7 pt-4">
          <span>© 2026 AB Collections. All rights reserved.</span>
          <div className="flex gap-5">
            <Link href="/privacy">Privacy policy</Link>
            <Link href="/terms">Terms of service</Link>
          </div>
          <span>Designed for your everyday.</span>
        </div>
      </div>
    </footer>
  );
}
