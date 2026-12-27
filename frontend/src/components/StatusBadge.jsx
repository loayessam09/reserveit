const STATUSES = {
  pending: { icon: '◐', text: 'Pending' },
  confirmed: { icon: '■', text: 'Confirmed' },
  rejected: { icon: '✕', text: 'Rejected' },
  cancelled: { icon: '□', text: 'Cancelled' },
};

export default function StatusBadge({ status }) {
  const info = STATUSES[status] || { icon: '·', text: status };

  return (
    <span className={`badge badge--${status}`}>
      <span aria-hidden="true">{info.icon}</span>
      {info.text}
    </span>
  );
}
