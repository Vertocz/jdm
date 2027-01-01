// app/components/FlecheDates.tsx

/** Flèche entre naissance et décès, dessinée : le caractère « → » n'est pas centré selon les polices. */
export default function FlecheDates() {
  return (
    <span className="pc-sep" aria-hidden="true">
      <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 4h10M8 1l3 3-3 3" />
      </svg>
    </span>
  );
}
