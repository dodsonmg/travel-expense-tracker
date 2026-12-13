const FAQS = [
  ['How do I track a trip?', 'Create or select a trip, set category budgets on Budget, and record purchases on Entry. Review List and Totals as charges arrive. Export a spreadsheet when finished.'],
  ['What is USD pending?', 'A GBP receipt amount has been recorded but the USD card charge has not yet been entered. Edit that expense when the charge appears. The app never converts or adds GBP and USD together.'],
  ['What is a planned expense?', 'A reservation or other unpaid commitment. It counts toward planned spending on Budget but not actual spending on Totals. Edit the same expense and mark it actual when paid.'],
  ['What does Archive do?', 'It hides a trip from the default trip list and Rollup without deleting anything. Use Show archived to access or unarchive it.'],
  ['What is included in a backup?', 'The JSON backup contains all trips, budgets and expenses. Restore replaces all existing app data. CSV and Excel exports cover only the selected trip and are not restorable backups.'],
  ['Does data leave my phone?', 'There are no accounts or sync. Data stays on the device unless you choose to export or back it up.'],
] as const;

export function HelpView() {
  return (
    <div className="stack">
      <div className="card">
        <h2>Install on your phone</h2>
        <h3 className="help-steps-label">iPhone (Safari)</h3>
        <ol className="help-steps">
          <li>Open this site in Safari.</li>
          <li>Tap Share, then Add to Home Screen.</li>
          <li>Confirm Add.</li>
        </ol>
        <h3 className="help-steps-label">Android (Chrome)</h3>
        <ol className="help-steps">
          <li>Open this site in Chrome.</li>
          <li>Open the menu and tap Install app or Add to Home screen.</li>
          <li>Confirm installation.</li>
        </ol>
        <p className="muted small">Open the app while online first; once ready, it works offline.</p>
      </div>
      {FAQS.map(([question, answer]) => (
        <details key={question} className="card">
          <summary>{question}</summary>
          <p className="muted small">{answer}</p>
        </details>
      ))}
    </div>
  );
}
