import { tableCode, plural } from '../utils/format';

export default function TableCard({ table, selected = false, children }) {
  let className = 'table-card';
  if (selected) className += ' is-selected';
  if (!table.isActive) className += ' is-off';

  return (
    <article className={className}>
      <div className="table-card__top">
        <span className="eyebrow">{table.section}</span>
        {!table.isActive && <span className="badge badge--off">□ Off</span>}
      </div>

      <p className="pixel table-card__number">{tableCode(table.tableNumber)}</p>

      <div className="table-card__seats">
        <span className="seat-dots" aria-hidden="true">
          {Array.from({ length: table.seats }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <span>{plural(table.seats, 'seat')}</span>
      </div>

      {children && <div className="table-card__footer">{children}</div>}
    </article>
  );
}
