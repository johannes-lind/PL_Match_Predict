/**
 * @file Rules & Instructions page. Static text: update it when the rules change
 * (points are in src/scoring.js, the deadline in src/routes/matches.js).
 */

/** Explains the idea of the game, how to use the app and how points are given. */
export default function Rules() {
  return (
    <section>
      <h1>Rules &amp; Instructions</h1>

      <h2>The idea</h2>
      <p>
        Predict Premier League matches, collect points and compete against others
        in private leagues.
      </p>

      <h2>How to play</h2>
      <ol>
        <li>On <strong>League</strong>, create a league and share its invite code, or join one with a code.</li>
        <li>On <strong>Predictions</strong>, open a match and enter goals and cards.</li>
        <li>Press <strong>Save prediction</strong>. A green check mark shows that it is saved.</li>
        <li>Follow your points under <strong>My results</strong> and in your league table.</li>
      </ol>

      <h2>Points</h2>
      <table>
        <thead><tr><th>Correct prediction</th><th>Points</th></tr></thead>
        <tbody>
          <tr><td>Outcome: home win, draw or away win</td><td>3</td></tr>
          <tr><td>Exact score, on top of the outcome</td><td>2</td></tr>
          <tr><td>Total yellow cards</td><td>1</td></tr>
          <tr><td>Total red cards</td><td>1</td></tr>
        </tbody>
      </table>
      <p>
        A perfect prediction gives 7 points. For example, if you predict 2–0 and the
        match ends 1–0, you get 3 points for the home win.
      </p>

      <h2>Rules</h2>
      <ul>
        <li>All predictions for a gameweek close when its first match kicks off.</li>
        <li>You can change a saved prediction as often as you like until then.</li>
        <li>Fields start at 0, but nothing counts until you press Save.</li>
        <li>Card totals cover both teams' players. Cards shown to managers don't count.</li>
        <li>Points are added after the final result arrives, which may not be immediately.</li>
        <li>Your points are the same in every league, including those from before you joined.</li>
      </ul>

      <h2>Your account</h2>
      <p>On <strong>Account</strong> you can change your password, or permanently delete your account and predictions.</p>
    </section>
  );
}
