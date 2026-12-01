import { useContext, useState } from 'react';
import axios from 'axios';
import { ShopContext } from '../context/ShopContext';

const Contact = () => {
  const { backendUrl } = useContext(ShopContext);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (event) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setNotice(null);
    try {
      const response = await axios.post(`${backendUrl}/api/contact`, formData);
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Unable to send your message.');
      }

      setFormData({ name: '', email: '', message: '' });
      setNotice({ type: 'success', message: response.data.message });
    } catch (error) {
      setNotice({
        type: 'error',
        message: error.response?.data?.message || error.message || 'Unable to save your message.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-6 pb-24">
      <header className="pb-6 pt-6 text-left sm:pt-8">
        <span className="inline-flex items-center gap-2 text-3xl uppercase text-gray-500">
          Contact <span className="font-medium text-gray-700">Us</span>
          <span className="h-px w-8 bg-gray-700 sm:w-12" />
        </span>
      </header>

      <div className="grid items-stretch gap-12 md:grid-cols-[1fr_1.1fr] md:gap-[72px]">
        <section>
          <h1 className="mb-4 text-3xl font-semibold tracking-tight text-gray-900">
            We&apos;d love to hear from you.
          </h1>
          <p className="mb-10 text-[15.5px] leading-relaxed text-gray-700">
            Questions about an order, sizing or a product? Send us a message using the form below.
          </p>

          <div className="mb-8">
            <h2 className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-gray-500">Email</h2>
            <p className="text-base text-gray-900">
              threadcartsupport@gmail.com
            </p>
          </div>
          <div className="mb-8">
            <h2 className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-gray-500">Phone</h2>
            <a className="text-base text-gray-900 hover:underline" href="tel:+910000000000">
              +91 00000 00000
            </a>
          </div>
          <div className="mb-8">
            <h2 className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-gray-500">Address</h2>
            <p className="text-base text-gray-900">Ludhiana, Punjab, India</p>
          </div>
          <div>
            <h2 className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-gray-500">Hours</h2>
            <p className="text-base text-gray-900">Mon – Sat, 10:00 – 18:00</p>
          </div>
        </section>

        <form onSubmit={onSubmit} className="flex flex-col gap-7 md:h-full md:justify-between">
          <div className="flex flex-col">
            <label htmlFor="contact-name" className="mb-2 text-xs uppercase tracking-[0.16em] text-gray-500">
              Name
            </label>
            <input
              id="contact-name"
              name="name"
              value={formData.name}
              onChange={onChange}
              autoComplete="name"
              required
              className="border-0 border-b border-gray-200 bg-transparent py-2.5 text-[15px] outline-none transition-colors focus:border-gray-900"
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor="contact-email" className="mb-2 text-xs uppercase tracking-[0.16em] text-gray-500">
              Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={formData.email}
              onChange={onChange}
              autoComplete="email"
              required
              className="border-0 border-b border-gray-200 bg-transparent py-2.5 text-[15px] outline-none transition-colors focus:border-gray-900"
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor="contact-message" className="mb-2 text-xs uppercase tracking-[0.16em] text-gray-500">
              Message
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              value={formData.message}
              onChange={onChange}
              required
              className="resize-y border-0 border-b border-gray-200 bg-transparent py-2.5 text-[15px] outline-none transition-colors focus:border-gray-900"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="self-start border border-gray-900 bg-gray-900 px-9 py-3.5 text-xs uppercase tracking-[0.18em] text-white transition-colors hover:bg-white hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Send message'}
          </button>
          {notice && (
            <p
              role={notice.type === 'error' ? 'alert' : 'status'}
              className={`text-sm ${
                notice.type === 'error'
                  ? 'text-red-600'
                  : 'text-gray-600'
              }`}
            >
              {notice.message}
            </p>
          )}
        </form>
      </div>
    </main>
  );
};

export default Contact;
