'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { LuMail, LuArrowRight } from 'react-icons/lu';
export default function Newsletter({ wide = false }: { wide?: boolean }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error('Enter a valid email address.');
      return;
    }
    try {
      const previous = JSON.parse(
        localStorage.getItem('ab_collections_subscribers') ?? '[]',
      ) as string[];
      localStorage.setItem(
        'ab_collections_subscribers',
        JSON.stringify([...new Set([...previous, email])]),
      );
      setSubscribed(true);
      toast.success('Your interest has been saved locally');
    } catch {
      toast.error('Please try again.');
    }
  }
  return (
    <div
      className={
        wide
          ? 'soft-panel flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 px-6 py-5'
          : ''
      }
    >
      <div>
        <h4 className={wide ? 'font-extrabold text-lg' : ''}>Good tech. Better offers.</h4>
        <p className="muted text-[11px] mt-1">
          Be the first to know about new arrivals and offers.
        </p>
      </div>
      <form
        onSubmit={submit}
        className={`flex items-center gap-2 field bg-white! mt-3 ${wide ? 'sm:w-[360px] sm:mt-0' : ''}`}
      >
        <LuMail size={17} className="muted" />
        <label className="sr-only" htmlFor={wide ? 'newsletter-wide' : 'newsletter-footer'}>
          Email address
        </label>
        <input
          id={wide ? 'newsletter-wide' : 'newsletter-footer'}
          className="outline-none min-w-0 flex-1 text-xs bg-transparent"
          type="email"
          required
          placeholder={subscribed ? 'You’re on the list!' : 'Enter your email address'}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSubscribed(false);
          }}
        />
        <button type="submit" className="icon-button gold small" aria-label="Subscribe to offers">
          <LuArrowRight size={17} />
        </button>
      </form>
    </div>
  );
}
