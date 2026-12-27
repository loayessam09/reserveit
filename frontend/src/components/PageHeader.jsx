import { useEffect } from 'react';

export default function PageHeader({ eyebrow, title, actions, children }) {
  useEffect(() => {
    document.title = `${title} · ReserveIt`;
  }, [title]);

  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="pixel page-header__title">{title}</h1>
        {children && <div className="page-header__text">{children}</div>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
