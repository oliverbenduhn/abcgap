// Bestenliste-Render-Prototype: zwei Sektionen mit Top-10 je Anordnung.
// Reine Präsentation — Daten werden per Prop reingereicht, kein Fetch hier.
// ponytail: Datenquelle wird erst nach #5 (Submit-Flow) angeschlossen.
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {copy} from './copy';

export type LeaderboardEntry = {
  name: string;
  suchzeitMs: number;
};

export type LeaderboardView = {
  alphabetical: LeaderboardEntry[];
  mixed: LeaderboardEntry[];
};

const TOP_N = 10;

function formatTime(ms: number) {
  return `${new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(ms / 1000)} s`;
}

function BoardSection({
  arrangementLabel,
  entries,
}: {
  arrangementLabel: string;
  entries: LeaderboardEntry[];
}) {
  const top = entries.slice(0, TOP_N);
  return (
    <section className="ledger-section">
      <Heading className="ledger-section-title" level={3}>
        {arrangementLabel}
      </Heading>
      {top.length === 0 ? (
        <Text className="ledger-empty" color="secondary">
          {copy.leaderboard.empty}
        </Text>
      ) : (
        <ol
          aria-label={`Bestenliste ${arrangementLabel}`}
          className="ledger-rows"
        >
          {top.map((entry, idx) => {
            const rank = idx + 1;
            const time = formatTime(entry.suchzeitMs);
            return (
              <li
                key={`${rank}-${entry.name}-${idx}`}
                className="ledger-row"
                role="listitem"
              >
                <span className="ledger-row-rank">{`${rank}.`}</span>
                <span className="ledger-row-name">{` ${entry.name}`}</span>
                <span className="ledger-row-time">{` · ${time}`}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function Leaderboard({
  view,
  loadError,
}: {
  view: LeaderboardView;
  loadError?: boolean;
}) {
  const showEmpty = (entries: LeaderboardEntry[]) => entries.length === 0;
  const renderSection = (
    arrangementLabel: string,
    entries: LeaderboardEntry[],
  ) =>
    loadError && showEmpty(entries) ? (
      <Text color="secondary">{copy.leaderboard.error}</Text>
    ) : showEmpty(entries) ? (
      <Text color="secondary">{copy.leaderboard.empty}</Text>
    ) : (
      <BoardSection arrangementLabel={arrangementLabel} entries={entries} />
    );
  return (
    <section
      aria-label={copy.leaderboard.title}
      className="ledger"
    >
      <Heading className="ledger-title" level={2}>
        {copy.leaderboard.title}
      </Heading>
      {renderSection(copy.arrangements.alphabetical, view.alphabetical)}
      {renderSection(copy.arrangements.mixed, view.mixed)}
    </section>
  );
}
