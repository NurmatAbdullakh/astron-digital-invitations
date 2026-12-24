/** Blind-embossed initials (minimal v2): two letters set on a diagonal, a ginkgo leaf without a name. Decorative. */
export default function Monogram({ letters }: { letters: readonly string[] }) {
  const [first, second] = letters;
  return (
    <span className="mi-monogram" data-count={letters.length} aria-hidden="true">
      {first ? <b>{first}</b> : <i className="mi-monogram-leaf" />}
      {second && <><i className="mi-monogram-rule" /><b>{second}</b></>}
    </span>
  );
}
