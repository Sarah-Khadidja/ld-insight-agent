export default function Icone({ nom, taille = "1.25rem" }) {
  return (
    <svg width={taille} height={taille} aria-hidden="true" focusable="false">
      <use href={`/icones.svg#${nom}`} />
    </svg>
  );
}
