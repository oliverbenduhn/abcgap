// Bestenliste-Render-Prototype: zwei Sektionen mit Top-10 je Anordnung.
// Reine Präsentation — Daten werden per Prop reingereicht, kein Fetch hier.
// ponytail: Datenquelle wird erst nach #5 (Submit-Flow) angeschlossen.
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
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
    <VStack gap={1} hAlign="start" width="100%">
      <Heading level={3}>{arrangementLabel}</Heading>
      {top.length === 0 ? (
        <Text color="secondary">{copy.leaderboard.empty}</Text>
      ) : (
        <Grid
          aria-label={`Bestenliste ${arrangementLabel}`}
          className="leaderboard-rows"
          columns={3}
          gap={1}
          width="100%"
        >
          {top.map((entry, idx) => {
            const rank = idx + 1;
            const text = copy.leaderboard.row(
              rank,
              entry.name,
              formatTime(entry.suchzeitMs),
            );
            return (
              <Text
                key={`${rank}-${entry.name}-${idx}`}
                className="leaderboard-row"
                hasTabularNumbers
                role="listitem"
              >
                {text}
              </Text>
            );
          })}
        </Grid>
      )}
    </VStack>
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
    <VStack
      aria-label={copy.leaderboard.title}
      className="leaderboard"
      gap={3}
      hAlign="center"
      width="100%"
    >
      <Heading level={2} justify="center">
        {copy.leaderboard.title}
      </Heading>
      {renderSection(copy.arrangements.alphabetical, view.alphabetical)}
      {renderSection(copy.arrangements.mixed, view.mixed)}
    </VStack>
  );
}
