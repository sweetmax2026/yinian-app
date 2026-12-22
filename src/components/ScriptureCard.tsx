export function ScriptureCard({ kicker, title, subtitle, action, onAction }: {
  kicker: string;
  title: string;
  subtitle: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <article className="scripture-card glass">
      <div className="scripture-card-copy">
        <p className="scripture-card-kicker">{kicker}</p>
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>
      <button type="button" className="scripture-action" onClick={onAction}>{action}</button>
    </article>
  );
}
