import { Link } from 'react-router-dom';
import { HeroBanner } from '../../components/HeroBanner';

const highlights = [
  { icon: '⚡', title: 'Live seat counts', text: 'See exactly how many seats are left before you book.' },
  { icon: '🎟️', title: 'Book in seconds', text: 'Choose your tickets and confirm. No hidden steps.' },
  {
    icon: '↩️',
    title: 'Easy cancellation',
    text: 'Change of plans? Cancel before the event starts and the seats go back.',
  },
];

export function LandingPage() {
  return (
    <main>
      <HeroBanner>
        <Link to="/register" className="btn bg-white text-indigo-700 hover:bg-indigo-50">
          Get started
        </Link>
        <Link to="/login" className="btn border border-white/40 text-white hover:bg-white/10">
          I already have an account
        </Link>
      </HeroBanner>
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-3">
        {highlights.map((item) => (
          <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-3xl" aria-hidden="true">
              {item.icon}
            </p>
            <h2 className="mt-3 text-lg font-bold text-slate-900">{item.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{item.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
