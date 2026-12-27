import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { getSlots, getTables } from '../api/tables';
import { formatDate } from '../api/client';
import { useConfig } from '../utils/useConfig';
import { dayString, isPast } from '../utils/dates';
import { MAX_DAYS_AHEAD } from '../utils/constants';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

export default function Home() {
  const { isAdmin } = useAuth();
  const config = useConfig();

  useEffect(() => {
    document.title = 'ReserveIt · Book a table';
  }, []);

  return (
    <>
      <section className="container hero">
        <div>
          <p className="eyebrow">ReserveIt · Table reservations · Open every day</p>
          <h1 className="pixel hero__title">A table, held for you</h1>
          <p className="hero__text">
            Pick a day, a sitting and the table you like. It is held for you the moment you book, and the restaurant
            confirms it soon after. No phone calls, no lost messages.
          </p>
          <div className="btn-row">
            {isAdmin ? (
              <Link to="/admin" className="btn btn--primary">
                ▶▶ Open bookings
              </Link>
            ) : (
              <Link to="/book" className="btn btn--primary">
                ▶▶ Book a table
              </Link>
            )}
            <Link to="/tables" className="btn">
              See the tables ↗
            </Link>
          </div>
        </div>

        <TodayBoard />
      </section>

      <section className="container">
        {config.loading && <Spinner label="Loading opening times" />}
        <ErrorMessage error={config.error} onRetry={config.reload} />
        {config.data && (
          <div className="cells cells--wide">
            <div className="cell">
              <p className="eyebrow">01 · Sittings</p>
              <p className="stat">
                <span className="pixel stat__value">{config.data.timeSlots.length}</span>
                <span className="stat__label">a day</span>
              </p>
              <p className="cell__text">{config.data.timeSlots.join(' · ')}. Each sitting is two hours.</p>
            </div>
            <div className="cell">
              <p className="eyebrow">02 · Sections</p>
              <p className="stat">
                <span className="pixel stat__value">{config.data.sections.length}</span>
                <span className="stat__label">to choose from</span>
              </p>
              <p className="cell__text">{config.data.sections.join(' · ')}. Pick one, or let us find any free table.</p>
            </div>
            <div className="cell">
              <p className="eyebrow">03 · Booking window</p>
              <p className="stat">
                <span className="pixel stat__value">{MAX_DAYS_AHEAD}</span>
                <span className="stat__label">days ahead</span>
              </p>
              <p className="cell__text">Book for today or any day in the next two months.</p>
            </div>
            <div className="cell">
              <p className="eyebrow">04 · Changes</p>
              <p className="stat">
                <span className="pixel stat__value stat__value--accent">◐</span>
                <span className="stat__label">while pending</span>
              </p>
              <p className="cell__text">Edit or cancel a booking yourself until the restaurant confirms it.</p>
            </div>
          </div>
        )}
      </section>

      <section className="container how">
        <h2 className="section-title">How booking works</h2>
        <ol className="how__steps">
          <li>
            <span className="pixel how__num">01</span>
            <h3>Pick a day</h3>
            <p>Choose the date and how many people are coming.</p>
          </li>
          <li>
            <span className="pixel how__num">02</span>
            <h3>Choose a time and table</h3>
            <p>See how many tables are free at each sitting, then pick the one you like.</p>
          </li>
          <li>
            <span className="pixel how__num">03</span>
            <h3>We confirm it</h3>
            <p>Your booking waits as pending until the restaurant confirms it. You can follow it in My bookings.</p>
          </li>
        </ol>
      </section>
    </>
  );
}

function TodayBoard() {
  const today = dayString(0);
  const { data, loading, error, reload } = useApi(async () => {
    const [slotData, tableData] = await Promise.all([getSlots({ date: today }), getTables()]);
    return { slots: slotData.slots, total: tableData.count };
  }, [today]);

  return (
    <div className="board">
      <div className="board__head">
        <span>
          <span className="dot" aria-hidden="true">
            ●{' '}
          </span>
          Today · free tables
        </span>
        <span>{formatDate(today)}</span>
      </div>

      {loading && <Spinner label="Checking today" />}
      <ErrorMessage error={error} onRetry={reload} />

      {data &&
        data.slots.map((slot) => {
          const passed = isPast(today, slot.time);
          let state = `${slot.freeTables} free`;
          if (slot.freeTables === 0) state = 'Full';
          if (passed) state = 'Passed';

          return (
            <div key={slot.time} className={passed ? 'board__row is-passed' : 'board__row'}>
              <span className="board__time">{slot.time}</span>
              <span className="meter" aria-hidden="true">
                {Array.from({ length: data.total }, (_, i) => (
                  <i key={i} className={i < slot.freeTables ? 'is-on' : ''} />
                ))}
              </span>
              <span className="board__state">{state}</span>
            </div>
          );
        })}

      {data && <p className="board__foot">Out of {data.total} tables · updates when you open the page</p>}
    </div>
  );
}
