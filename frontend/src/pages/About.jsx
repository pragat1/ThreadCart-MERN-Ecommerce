import { Link } from 'react-router-dom';
import { assets } from '../assets/assets';

const About = () => {
  return (
    <main className="mx-auto max-w-6xl px-6 pb-24">
      <header className="pb-5 pt-6 text-left sm:pb-6 sm:pt-8">
        <span className="inline-flex items-center gap-2 text-3xl uppercase text-gray-500">
          About <span className="font-medium text-gray-700">Us</span>
          <span className="h-px w-8 bg-gray-700 sm:w-12" />
        </span>
      </header>

      <section className="grid items-stretch gap-8 md:grid-cols-2 md:gap-10">
        <img
          src={assets.about_img}
          alt="ThreadCart clothing collection"
          className="aspect-[4/5] w-full bg-[#f6f6f4] object-cover md:h-full md:aspect-auto"
        />
        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.2em] text-gray-500">Our story</p>
          <h1 className="mb-4 text-3xl font-semibold tracking-tight text-gray-900">
            Simple clothing, thoughtfully made.
          </h1>
          <p className="mb-4 text-[15.5px] leading-relaxed text-gray-700">
            ThreadCart is a clothing store for Men, Women and Kids, built around one idea: shopping for what you wear should feel easy and honest.
          </p>
          <p className="mb-4 text-[15.5px] leading-relaxed text-gray-700">
            We keep our collections focused and our design clean, so the clothes stand out. From topwear and bottomwear to winterwear, every piece is chosen for comfort, quality and everyday style.
          </p>
          <p className="text-[15.5px] leading-relaxed text-gray-700">
            Browse by category, pick your size, and check out with Cash on Delivery or secure online payment. We handle the rest.
          </p>

          <section className="mt-8">
            <p className="mb-2 text-xs uppercase tracking-[0.2em] text-gray-500">Why ThreadCart</p>
            <h2 className="mb-3 text-xl font-semibold tracking-tight text-gray-900">Shopping, made simple</h2>
            <div className="divide-y border-y border-gray-200">
              <article className="grid grid-cols-[0.8fr_1.2fr] gap-4 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-900">Quality first</h3>
                <p className="text-sm leading-relaxed text-gray-700">
                  Carefully selected pieces for every season and every member of the family.
                </p>
              </article>
              <article className="grid grid-cols-[0.8fr_1.2fr] gap-4 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-900">Easy checkout</h3>
                <p className="text-sm leading-relaxed text-gray-700">
                  Cash on Delivery or secure online payment through Razorpay.
                </p>
              </article>
              <article className="grid grid-cols-[0.8fr_1.2fr] gap-4 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-900">Here to help</h3>
                <p className="text-sm leading-relaxed text-gray-700">
                  Reach us any time with questions about your order or a product.
                </p>
              </article>
            </div>
          </section>

          <section className="mt-6 flex flex-col gap-4 bg-[#f6f6f4] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-gray-900">Find your next favourite piece</h2>
            <Link
              to="/collection"
              className="inline-block self-start border border-gray-900 bg-gray-900 px-6 py-3 text-xs uppercase tracking-[0.16em] text-white transition-colors hover:bg-white hover:text-gray-900 sm:self-auto"
            >
              Shop the collection
            </Link>
          </section>
        </div>
      </section>
    </main>
  );
};

export default About;
