'use client';
import { useState } from 'react';
import {
  LuSmartphone,
  LuPackage,
  LuShoppingBag,
  LuMessagesSquare,
  LuMail,
  LuPaperclip,
  LuArrowRight,
} from 'react-icons/lu';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { SendMessage } from '@/redux/actions/contactActions';
import Button from '../ui/Button';
export default function ContactForm({ reference = '' }: { reference?: string }) {
  const dispatch = useAppDispatch();
  const loading = useAppSelector((s) => s.account.loading);
  const [topic, setTopic] = useState(reference ? 'Order help' : 'Product advice');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [sent, setSent] = useState(false);
  async function file(e: React.ChangeEvent<HTMLInputElement>) {
    const item = e.target.files?.[0];
    if (!item) return;
    if (!/^image\/(jpeg|png|webp)$/.test(item.type) || item.size > 2 * 1024 * 1024) {
      toast.error('Choose a JPG, PNG or WebP image under 2 MB.');
      e.target.value = '';
      return;
    }
    const value = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(item);
    });
    setAttachment(value);
    setFileName(item.name);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const ok = await dispatch(
      SendMessage({
        name: String(fd.get('name')),
        email: String(fd.get('email')),
        phone: String(fd.get('phone') ?? ''),
        reference: String(fd.get('reference') ?? ''),
        message: String(fd.get('message')),
        topic,
        attachment,
      }),
    );
    if (ok) {
      form.reset();
      setAttachment(null);
      setFileName('');
      setSent(true);
    }
  }
  return (
    <section className="contact-form">
      <span className="block w-12 h-0.5 bg-gold mb-5" />
      <h2 className="text-[36px]!">Send us a message.</h2>
      <p className="muted text-sm mt-2">Choose a topic and tell us how we can help.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 mb-7">
        {[
          { name: 'Product advice', icon: LuSmartphone },
          { name: 'Order help', icon: LuPackage },
          { name: 'Bundle enquiry', icon: LuShoppingBag },
          { name: 'Other', icon: LuMessagesSquare },
        ].map((t) => (
          <button
            type="button"
            key={t.name}
            className={`neu-button flex-col! sm:flex-row! rounded-2xl! px-3! py-4! text-[10px]! ${topic === t.name ? 'border-[#b38b4d]! gold-text' : ''}`}
            onClick={() => setTopic(t.name)}
            aria-pressed={topic === t.name}
          >
            <t.icon size={23} />
            {t.name}
          </button>
        ))}
      </div>
      <form onSubmit={submit}>
        <div className="grid sm:grid-cols-2 gap-5">
          {[
            {
              name: 'name',
              label: 'Full name',
              placeholder: 'Your full name',
              type: 'text',
              required: true,
            },
            {
              name: 'email',
              label: 'Email address',
              placeholder: 'you@example.com',
              type: 'email',
              required: true,
            },
            {
              name: 'phone',
              label: 'Phone number (optional)',
              placeholder: '+92',
              type: 'tel',
              required: false,
            },
            {
              name: 'reference',
              label: 'Order reference (optional)',
              placeholder: 'e.g. AB-1048',
              type: 'text',
              required: false,
            },
          ].map((f) => (
            <div key={f.name}>
              <label className="field-label" htmlFor={`contact-${f.name}`}>
                {f.label}
              </label>
              <input
                className="field"
                id={`contact-${f.name}`}
                name={f.name}
                type={f.type}
                placeholder={f.placeholder}
                required={f.required}
                defaultValue={f.name === 'reference' ? reference : undefined}
                maxLength={100}
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="contact-message">
              Your message
            </label>
            <textarea
              className="field min-h-[150px]!"
              id="contact-message"
              name="message"
              placeholder="Tell us about your device, order or question…"
              required
              minLength={10}
              maxLength={2500}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <LuPaperclip size={19} />
          <span className="muted text-xs">Attach a photo (optional)</span>
          <label className="neu-button small cursor-pointer">
            Choose file
            <input
              className="sr-only"
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={file}
            />
          </label>
          {fileName && <span className="text-xs gold-text truncate max-w-[180px]">{fileName}</span>}
        </div>
        <label className="flex items-center gap-3 mt-6 mb-5 text-xs">
          <input type="checkbox" required className="checkbox" />
          <span>
            I agree to the{' '}
            <Link href="/privacy" className="gold-text underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <Button type="submit" variant="gold" className="w-full py-4! text-sm!" disabled={loading}>
          <LuMail size={22} />
          {loading ? 'Saving your message…' : 'Send message'}
          <LuArrowRight size={18} />
        </Button>
        {sent ? (
          <p className="gold-text text-xs text-center mt-4" role="status">
            Your message is saved on this device. Thank you for sharing the details.
          </p>
        ) : (
          <p className="muted text-[11px] text-center mt-4">
            Share the details that will help us find the right answer.
          </p>
        )}
      </form>
    </section>
  );
}
