import { formatDate } from '../api/client';
import { tableCode } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function ReservationCard({ reservation, showCustomer = false, children }) {
  const { date, time, guests, note, status, table, customer } = reservation;

  return (
    <article className={`res-card res-card--${status}`}>
      <div>
        <p className="pixel res-card__time">{time}</p>
        <p className="res-card__date">{formatDate(date)}</p>
      </div>

      <dl className="res-card__details">
        <div>
          <dt>Table</dt>
          <dd>{table ? `${tableCode(table.tableNumber)} · ${table.section}` : 'Removed'}</dd>
        </div>
        <div>
          <dt>Guests</dt>
          <dd>{guests}</dd>
        </div>
        {showCustomer && customer && (
          <div>
            <dt>Customer</dt>
            <dd>
              {customer.name}
              <span className="res-card__sub">{customer.email}</span>
              {customer.phone && <span className="res-card__sub">{customer.phone}</span>}
            </dd>
          </div>
        )}
        {note && (
          <div className="res-card__note">
            <dt>Note</dt>
            <dd>“{note}”</dd>
          </div>
        )}
      </dl>

      <div className="res-card__side">
        <StatusBadge status={status} />
        {children && <div className="btn-row">{children}</div>}
      </div>
    </article>
  );
}
