/** @file Top navigation bar, shown when logged in. */

const PAGES = [
  ['league', 'League'],
  ['predictions', 'Predictions'],
  ['season', 'Season'],
  ['rules', 'Rules & Instructions'],
  ['account', 'Account'],
];

/**
 * @param {object} props
 * @param {string} props.page Current page id
 * @param {string} props.username
 * @param {() => void} props.onLogout
 */
export default function NavBar({ page, username, onLogout }) {
  return (
    <nav>
      <strong className="brand">PL Match Predict</strong>
      {PAGES.map(([id, label]) => (
        <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{label}</a>
      ))}
      <span>{username}</span>
      <button onClick={onLogout}>Log out</button>
    </nav>
  );
}
