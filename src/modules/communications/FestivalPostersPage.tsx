/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 29/12/2026
 * @description Festival greetings and posters — send via WhatsApp. Artwork can be replaced later.
 */
import { MessageCircle } from 'lucide-react';
import { PageHeader } from '../../components/ui';

const POSTERS = [
  {
    id: 'pongal',
    title: 'Pongal',
    message:
      'Chit Solution wishes you a happy Pongal. May this harvest bring prosperity to your family. — Template (replace later)',
    tone: '#f59e0b',
  },
  {
    id: 'diwali',
    title: 'Diwali',
    message:
      'Chit Solution wishes you a happy Diwali. Light, savings, and on-time chit turns. — Template (replace later)',
    tone: '#dc2626',
  },
  {
    id: 'newyear',
    title: 'New Year',
    message:
      'Happy New Year from Chit Solution. Thank you for being a member. — Template (replace later)',
    tone: '#2563eb',
  },
  {
    id: 'ramzan',
    title: 'Ramzan',
    message:
      'Chit Solution wishes you Ramzan Mubarak. Peace and good health to you and your family. — Template (replace later)',
    tone: '#059669',
  },
];

export default function FestivalPostersPage() {
  const send = (message: string) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups">
      <PageHeader
        title="Festival and posters"
        description="Pick a greeting and send it on WhatsApp. Poster artwork and final wording can be added later."
      />
      <div className="poster-grid">
        {POSTERS.map((item) => (
          <article key={item.id} className="poster-card">
            <div className="poster-art" style={{ background: item.tone }}>
              {item.title}
            </div>
            <h3>{item.title}</h3>
            <p>{item.message}</p>
            <button type="button" className="cg-list-whatsapp" onClick={() => send(item.message)}>
              <MessageCircle size={15} />
              Send WhatsApp
            </button>
          </article>
        ))}
      </div>
      <style>{`
        .poster-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 16px;
          padding: 8px 4px 24px;
        }
        .poster-card {
          background: #fff;
          border-radius: 16px;
          padding: 14px;
          box-shadow: 0 8px 24px rgba(11, 29, 55, 0.08);
        }
        .poster-art {
          height: 120px;
          border-radius: 12px;
          color: #fff;
          display: grid;
          place-items: center;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        .poster-card h3 { margin: 0 0 6px; font-size: 1.05rem; }
        .poster-card p { color: #475569; font-size: 0.9rem; min-height: 72px; }
      `}</style>
    </div>
  );
}
