import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, WarningCircle } from '@phosphor-icons/react';
import { ApiError, apiService, type GuestSession } from '../api/apiService';
import { OtpInput } from '../components/OtpInput';
import { TextField } from '../components/TextField';
import { TicketPass } from '../components/TicketPass';
import { phoneDigits } from '../lib/format';
import s from './TicketPage.module.css';

const CODE_LENGTH = 6;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// 503 : message du serveur aussi (« envoi des codes momentanément indisponible, réessayez »)
const errorMessage = (err: unknown) =>
  err instanceof ApiError && err.serverMessage && (err.status < 500 || err.status === 503)
    ? err.serverMessage
    : "La demande n'a pas abouti. Vérifiez votre connexion et réessayez.";

/**
 * Billets achetés sans compte, retrouvés avec le numéro. Le code part par SMS au numéro quand le serveur
 * le propose (premier choix : il prouve qu'on a le téléphone), sinon à l'e-mail donné lors de l'achat
 * (session limitée aux commandes passées avec ce numéro et cet e-mail). La session dure 30 minutes et
 * reste en mémoire, jamais stockée.
 */
export function RecoverTicketsPage() {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [code, setCode] = useState('');
  const [session, setSession] = useState<GuestSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [bySms, setBySms] = useState(false);

  const { data: smsAvailable = false } = useQuery({
    queryKey: ['guest-access-sms'],
    queryFn: () => apiService.guestAccess.smsAvailable(),
  });
  // SMS par défaut dès que le serveur le propose
  useEffect(() => setBySms(smsAvailable), [smsAvailable]);

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['guest-session-tickets', session?.sessionToken],
    queryFn: () => apiService.guestAccess.tickets(session!.sessionToken),
    enabled: !!session,
  });

  const canRequest = phoneDigits(phone).length >= 8 && (bySms || EMAIL_PATTERN.test(email.trim()));

  const requestCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!canRequest || busy) return;
    setBusy(true);
    setError('');
    try {
      setSent(await apiService.guestAccess.requestCode(phone, bySms ? null : email, bySms ? 'SMS' : 'EMAIL'));
      setCode('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== CODE_LENGTH || busy) return;
    setBusy(true);
    setError('');
    try {
      setSession(await apiService.guestAccess.verify(phone, code));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container container--sm">
      <Link to="/billets" className={`back-link ${s.back}`}><ArrowLeft size={17} />Mes billets</Link>
      <h1 className="screen-title">Retrouver mes billets</h1>

      {error && (
        <div role="alert" style={{ display: 'flex', gap: 8, color: 'var(--acc2)', marginTop: 12 }}>
          <WarningCircle size={20} />{error}
        </div>
      )}

      {!session && (
        <>
          <p style={{ color: 'var(--ink2)' }}>
            {bySms
              ? 'Pour vos achats sans compte : saisissez le numéro utilisé pour payer. Un code vous est envoyé par SMS sur ce numéro.'
              : "Pour vos achats sans compte : saisissez le numéro utilisé pour payer et l'e-mail donné lors de l'achat. Un code vous est envoyé à cet e-mail."}
          </p>
          <form onSubmit={requestCode} style={{ display: 'grid', gap: 12, maxWidth: 420, marginTop: 16 }}>
            <TextField label="Numéro de téléphone" phone value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="074 12 34 56" />
            {!bySms && (
              <TextField
                label="E-mail utilisé lors de l'achat"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
              />
            )}
            <button type="submit" className="btn btn--primary" disabled={busy || !canRequest}>
              {sent ? 'Renvoyer un code' : bySms ? 'Recevoir un code par SMS' : 'Recevoir un code par e-mail'}
            </button>
            {/* SMS en premier ; l'e-mail reste possible (pas de réseau, numéro changé…) */}
            {smsAvailable && (
              <button
                type="button"
                className="btn btn--outline"
                disabled={busy}
                onClick={() => {
                  setBySms(!bySms);
                  setSent('');
                  setError('');
                  setCode('');
                }}
              >
                {bySms ? 'Pas de SMS reçu ? Recevoir le code par e-mail' : 'Recevoir le code par SMS'}
              </button>
            )}
          </form>

          {sent && (
            <form onSubmit={verify} style={{ display: 'grid', gap: 12, maxWidth: 420, marginTop: 24 }}>
              <p role="status">{sent}</p>
              <OtpInput id="recover-code" value={code} onChange={setCode} length={CODE_LENGTH} autoFocus />
              <button type="submit" className="btn btn--primary" disabled={busy || code.length !== CODE_LENGTH}>
                Voir mes billets
              </button>
            </form>
          )}
        </>
      )}

      {session && (
        <section style={{ marginTop: 16 }}>
          <p style={{ color: 'var(--ink2)' }}>Accès ouvert pendant 30 minutes. Téléchargez vos billets pour les garder.</p>
          {isLoading && <p>Chargement…</p>}
          {tickets?.length === 0 && <p>Aucun billet payé trouvé pour ces informations.</p>}
          {tickets?.map((t) => (
            <TicketPass key={t.ref} ticket={t} download={() => apiService.guestAccess.downloadPdf(session.sessionToken, t.ref)} />
          ))}
        </section>
      )}
    </main>
  );
}
