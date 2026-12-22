import { Link } from 'react-router-dom';
import { Compass, MapPin } from '@phosphor-icons/react';
import { useEvents, useFavorites } from '../api/hooks';
import { EmptyState } from '../components/EmptyState';
import { FavButton } from '../components/FavButton';
import { formatShortDate, formatTime, fromPrice, plural } from '../lib/format';
import nofavAnim from '../assets/lottie/nofav.json';
import { Loading } from './Loading';
import s from './FavoritesPage.module.css';

export function FavoritesPage() {
  // Avec un compte, la liste vient du serveur ; sans compte, des événements publiés gardés dans le navigateur
  const { ids, accountEvents, isLoading: favLoading } = useFavorites();
  const { data: events, isLoading } = useEvents();
  if (favLoading || (!accountEvents && (isLoading || !events))) return <Loading />;
  const favs = accountEvents ?? (events ?? []).filter((e) => ids.includes(e.id));

  return (
    <main className="container">
      <div className={s.head}>
        <h1 className="screen-title">Favoris</h1>
        <span className={s.count}>{plural(favs.length, 'événement')}</span>
      </div>
      <div className={s.rule} />
      {favs.length === 0 ? (
        <EmptyState
          lottie={nofavAnim}
          caption="Aucun évènement en favoris"
          title="Rien de gardé"
          titleItalic="pour l'instant."
          body="Cliquez sur le cœur d'un événement et il vous attendra ici, avec son prix et sa date."
          cta={<Link to="/explorer" className="btn btn--primary">Explorer les événements</Link>}
          secondary={<Link to="/" className="btn btn--outline">Voir l'affiche</Link>}
        />
        // <Compass size={19} />
      ) : (
        <div className={s.grid}>
          {favs.map((e) => (
            <article key={e.id} className={s.card}>
              <div className={s.media}>
                <img src={e.image} alt="" className="evimg" />
                <div className={s.shade} />
                <FavButton eventId={e.id} name={e.name} large />
                <div className={s.over}>
                  <div className={s.date}>{formatShortDate(e.startsAt)} · {formatTime(e.startsAt)}</div>
                  <h2 className={s.name}><Link to={`/evenements/${e.id}`}>{e.name}</Link></h2>
                </div>
              </div>
              <div className={s.foot}>
                <span className={s.venue}><MapPin size={15} color="var(--ink3)" />{e.venue}</span>
                <span className={s.price}>{fromPrice(e.priceFrom)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
