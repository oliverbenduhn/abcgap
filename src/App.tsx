import {useCallback, useEffect, useRef, useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Button} from '@astryxdesign/core/Button';
import {Center} from '@astryxdesign/core/Center';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Switch} from '@astryxdesign/core/Switch';
import {VStack} from '@astryxdesign/core/VStack';
import {copy, ROUNDS_PER_GAME} from './copy';
import {createRundeTimer} from './runde-timer';
import {createPartie, type Arrangement, type PartieZustand} from './partie';
import {localGameStorage} from './persistence';
import {shuffle} from './shuffle';
import {Leaderboard, type LeaderboardView} from './leaderboard';

// ponytail: Mock-Daten ausschließlich für Render-Prototype. Wird nach #5 durch
// echte Fetch-Logik ersetzt — bis dahin muss der Code-Pfad sichtbar sein.
const leaderboardMock: LeaderboardView = {
  alphabetical: [
    {name: 'Mira', suchzeitMs: 9_800},
    {name: 'Jo', suchzeitMs: 11_200},
    {name: 'Alex', suchzeitMs: 12_450},
  ],
  mixed: [],
};

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
type BestTimes = Partial<Record<Arrangement, number>>;
type GamePhase = 'selection' | 'playing' | 'celebrating' | 'paused' | 'finished';

const celebrationDelayMs = 800;
let audioContext: AudioContext | undefined;

function loadBestTimes(): BestTimes {
  return localGameStorage.bestTimes.read();
}

function formatTime(milliseconds: number) {
  return `${new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(milliseconds / 1000)} s`;
}

function playFeedback(kind: 'correct' | 'error') {
  try {
    audioContext ??= new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = kind === 'correct' ? 520 : 180;
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.14);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch {
    // Audio feedback is progressive enhancement.
  }
  try {
    navigator.vibrate?.(kind === 'error' ? 40 : [20, 30, 20]);
  } catch {
    // Haptic feedback is progressive enhancement.
  }
}

export function App() {
  const [partieZustand, setPartieZustand] = useState<PartieZustand>();
  const [feedback, setFeedback] = useState('');
  const [phase, setPhase] = useState<GamePhase>('selection');
  const [searchTime, setSearchTime] = useState(0);
  const [bestTimes, setBestTimes] = useState<BestTimes>(loadBestTimes);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isRecordEligible, setIsRecordEligible] = useState(true);
  const [hasSensoryFeedback, setHasSensoryFeedback] = useState(
    () => localGameStorage.sensory.read(),
  );
  const [hasSeenHint, setHasSeenHint] = useState(false);
  // Partie-/Timer-Lebenszyklus liegt in den Modulen; Refs halten sie über Renders.
  const rundeTimer = useRef(createRundeTimer({clock: () => Date.now()}));
  const partie = useRef<ReturnType<typeof createPartie> | undefined>(undefined);
  const resumePhase = useRef<'playing' | 'celebrating' | 'finished'>('playing');
  const celebrateTimeout = useRef<number | undefined>(undefined);

  const {
    anordnung,
    runde: roundIndex = 0,
    fehlversuche = 0,
    aufloesungen = 0,
    fehlenderBuchstabe,
    rasterBuchstaben: gridLetters,
  } = partieZustand ?? {};

  const startGame = (nextArrangement: Arrangement) => {
    if (celebrateTimeout.current !== undefined) {
      window.clearTimeout(celebrateTimeout.current);
      celebrateTimeout.current = undefined;
    }
    const fehlendeBuchstaben = shuffle(alphabet, () => Math.random()).slice(0, ROUNDS_PER_GAME);
    const timer = createRundeTimer({clock: () => Date.now()});
    timer.startRound();
    rundeTimer.current = timer;
    const neuePartie = createPartie({
      anordnung: nextArrangement,
      fehlendeBuchstaben,
      vorherigeBestzeitMs: bestTimes[nextArrangement],
      timer,
      alphabet,
      random: () => Math.random(),
    });
    partie.current = neuePartie;
    setPartieZustand(neuePartie.zustand());
    setSearchTime(0);
    setIsNewBest(false);
    setIsRecordEligible(true);
    setFeedback('');
    setHasSeenHint(true);
    setPhase('playing');
    resumePhase.current = 'playing';
  };

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (
        document.visibilityState === 'hidden' &&
        gridLetters &&
        (phase === 'playing' || phase === 'celebrating')
      ) {
        if (phase === 'playing') {
          rundeTimer.current.pause();
        }
        resumePhase.current = phase;
        setPhase('paused');
      }
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () =>
      document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, [gridLetters, phase]);

  const handleCelebrateDone = useCallback(() => {
    const p = partie.current;
    if (!p) return;
    const resultat = p.step({art: 'celebrateDone'});
    setPartieZustand(resultat.zustand);
    if (resultat.phase === 'playing') {
      setPhase((currentPhase) => {
        if (currentPhase === 'paused') {
          resumePhase.current = 'playing';
          return 'paused';
        }
        return 'playing';
      });
      // timer.startRound() lebt im Partie-Modul (zusammen mit der State-Mutation).
    } else if (resultat.phase === 'finished') {
      setSearchTime(resultat.partSuchzeitMs);
      setIsRecordEligible(resultat.rekordFaehig);
      setIsNewBest(resultat.neueBestzeit !== undefined);
      if (resultat.neueBestzeit !== undefined && resultat.zustand.anordnung) {
        const neue = resultat.neueBestzeit;
        const anordnungFuerBestzeit = resultat.zustand.anordnung;
        setBestTimes((currentBestTimes) => {
          const next = {...currentBestTimes, [anordnungFuerBestzeit]: neue};
          localGameStorage.bestTimes.write(next);
          return next;
        });
      }
      setPhase((currentPhase) => {
        if (currentPhase === 'paused') {
          resumePhase.current = 'finished';
          return 'paused';
        }
        return 'finished';
      });
    }
  }, []);

  const starteCelebrate = useCallback(
    (feedback: string) => {
      setFeedback(feedback);
      setPhase('celebrating');
      if (celebrateTimeout.current !== undefined) {
        window.clearTimeout(celebrateTimeout.current);
      }
      celebrateTimeout.current = window.setTimeout(
        handleCelebrateDone,
        celebrationDelayMs,
      );
    },
    [handleCelebrateDone],
  );

  const submitAnswer = useCallback(
    (letter: string) => {
      const p = partie.current;
      if (!p || phase !== 'playing' || !fehlenderBuchstabe) return;
      if (letter !== fehlenderBuchstabe) {
        const r = p.step({art: 'wrongAnswer', buchstabe: letter});
        setPartieZustand(r.zustand);
        setFeedback(copy.answer.wrong(letter));
        if (hasSensoryFeedback) playFeedback('error');
        return;
      }
      const r = p.step({art: 'correctAnswer', buchstabe: letter});
      setPartieZustand(r.zustand);
      if (hasSensoryFeedback) playFeedback('correct');
      starteCelebrate(copy.answer.correct(letter));
    },
    [fehlenderBuchstabe, hasSensoryFeedback, phase, starteCelebrate],
  );

  const revealSolution = useCallback(() => {
    const p = partie.current;
    if (!p || phase !== 'playing' || !fehlenderBuchstabe) return;
    const geloest = fehlenderBuchstabe;
    const r = p.step({art: 'revealedSolution', buchstabe: geloest});
    setPartieZustand(r.zustand);
    if (hasSensoryFeedback) playFeedback('correct');
    starteCelebrate(copy.answer.revealed(geloest));
  }, [fehlenderBuchstabe, hasSensoryFeedback, phase, starteCelebrate]);

  const switchArrangement = () => {
    if (celebrateTimeout.current !== undefined) {
      window.clearTimeout(celebrateTimeout.current);
      celebrateTimeout.current = undefined;
    }
    partie.current = undefined;
    setPartieZustand(undefined);
    setPhase('selection');
    setFeedback('');
  };

  const resumeGame = () => {
    if (resumePhase.current === 'playing') {
      rundeTimer.current.resume();
    }
    setPhase(resumePhase.current);
  };

  const changeSensoryFeedback = (isEnabled: boolean) => {
    setHasSensoryFeedback(isEnabled);
    localGameStorage.sensory.write(isEnabled);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      const letter = event.key.toUpperCase();
      if (/^[A-Z]$/.test(letter)) {
        event.preventDefault();
        submitAnswer(letter);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [submitAnswer]);

  const handleAnswerChange = (value: string) => {
    const letter = value.trim().toUpperCase();
    if (/^[A-Z]$/.test(letter)) submitAnswer(letter);
  };

  const arrangementLabel = anordnung
    ? copy.arrangements[anordnung]
    : '';
  const isCelebrating = phase === 'celebrating';

  return (
    <AppShell
      className="game-shell"
      contentPadding={4}
      height="fill"
      mobileNav={false}
      variant="surface"
    >
      <VStack
        className={gridLetters ? 'game-stage is-active' : 'game-stage'}
        gap={gridLetters ? 3 : 4}
        hAlign="center"
        vAlign={gridLetters ? 'start' : 'center'}
        height="100%"
      >
        <Heading level={1} type="display-1" justify="center">
          {copy.title}
        </Heading>
        {!gridLetters ? (
          <Text type="large" color="secondary" justify="center">
            {copy.introduction}
          </Text>
        ) : null}
        {!gridLetters && !hasSeenHint ? (
          <Text className="first-hint" justify="center" weight="bold">
            {copy.firstHint}
          </Text>
        ) : null}
        <Switch
          label={copy.sensoryFeedback}
          onChange={changeSensoryFeedback}
          value={hasSensoryFeedback}
        />
        {phase === 'paused' ? (
          <VStack gap={4} hAlign="center" aria-live="assertive">
            <Heading level={2} justify="center">
              {copy.pause.title}
            </Heading>
            <Text color="secondary" justify="center">
              {copy.pause.description}
            </Text>
            <Button
              label={copy.pause.continue}
              onClick={resumeGame}
              size="lg"
              variant="primary"
            />
          </VStack>
        ) : phase === 'finished' ? (
          <VStack gap={4} hAlign="center" aria-live="polite">
            <Heading level={2} justify="center">
              {copy.result.title}
            </Heading>
            <Text type="large" hasTabularNumbers>
              {copy.result.failedAttempts(fehlversuche)}
            </Text>
            <Text type="large" hasTabularNumbers>
              {copy.result.revelations(aufloesungen)}
            </Text>
            <Text type="large" hasTabularNumbers>
              {copy.result.searchTime(formatTime(searchTime))}
            </Text>
            {isNewBest ? (
              <Text className="new-best" weight="bold">
                {copy.result.newBest}
              </Text>
            ) : null}
            {!isRecordEligible ? (
              <Text color="secondary">{copy.result.notEligible}</Text>
            ) : null}
            <Grid columns={2} gap={3} width="100%">
              <Button
                label={copy.result.repeat}
                onClick={() => anordnung && startGame(anordnung)}
                size="lg"
                variant="secondary"
              />
              <Button
                label={copy.result.switchArrangement}
                onClick={switchArrangement}
                size="lg"
                variant="secondary"
              />
            </Grid>
          </VStack>
        ) : gridLetters ? (
          <VStack gap={3} hAlign="center" width="100%">
            <Text type="label" weight="bold" aria-live="polite">
              {copy.round(arrangementLabel, roundIndex)}
            </Text>
            <Center className="grid-frame" width="100%">
              <Grid
                aria-label={copy.gridLabel}
                className={
                  isCelebrating ? 'letter-grid is-celebrating' : 'letter-grid'
                }
                columns={5}
                gap={2}
                role="list"
                width="100%"
              >
                {gridLetters.map((letter) => (
                  <Center className="letter-card" key={letter} role="listitem">
                    <Text className="letter" weight="bold">
                      {letter}
                    </Text>
                  </Center>
                ))}
              </Grid>
              {isCelebrating && fehlenderBuchstabe ? (
                <Center
                  aria-label={copy.answer.reward(fehlenderBuchstabe)}
                  className="reward-card"
                  role="status"
                >
                  <Heading aria-hidden className="reward-letter" level={2}>
                    {fehlenderBuchstabe}
                  </Heading>
                </Center>
              ) : null}
            </Center>
            <TextInput
              key={roundIndex}
              hasAutoFocus
              label={copy.answer.label}
              onChange={handleAnswerChange}
              placeholder={copy.answer.placeholder}
              size="lg"
              value=""
            />
            <Button
              isDisabled={isCelebrating}
              label={copy.answer.reveal}
              onClick={revealSolution}
              size="sm"
              variant="ghost"
            />
            <Text
              aria-live={isCelebrating ? 'off' : 'assertive'}
              className={isCelebrating ? 'feedback is-success' : 'feedback'}
              weight="bold"
            >
              {feedback || '\u00a0'}
            </Text>
          </VStack>
        ) : (
          <Grid className="arrangement-grid" columns={2} gap={3} width="100%">
            <Button
              label={copy.arrangements.alphabetical}
              onClick={() => startGame('alphabetical')}
              size="lg"
              variant="secondary"
            />
            <Button
              label={copy.arrangements.mixed}
              onClick={() => startGame('mixed')}
              size="lg"
              variant="secondary"
            />
          </Grid>
        )}
        {!gridLetters ? (
          <Leaderboard view={leaderboardMock} />
        ) : null}
        {!gridLetters &&
        (bestTimes.alphabetical !== undefined || bestTimes.mixed !== undefined) ? (
          <VStack gap={1} hAlign="center">
            {bestTimes.alphabetical !== undefined ? (
              <Text type="supporting" hasTabularNumbers>
                {copy.bestTime(
                  copy.arrangements.alphabetical,
                  formatTime(bestTimes.alphabetical),
                )}
              </Text>
            ) : null}
            {bestTimes.mixed !== undefined ? (
              <Text type="supporting" hasTabularNumbers>
                {copy.bestTime(
                  copy.arrangements.mixed,
                  formatTime(bestTimes.mixed),
                )}
              </Text>
            ) : null}
          </VStack>
        ) : null}
        <HStack as="footer" gap={4} hAlign="center" paddingBlock={1}>
          <Link
            hasUnderline
            href={copy.legal.imprint.href}
            isExternalLink
            newTabLabel={copy.legal.newTabLabel}
          >
            {copy.legal.imprint.label}
          </Link>
          <Link
            hasUnderline
            href={copy.legal.privacy.href}
            isExternalLink
            newTabLabel={copy.legal.newTabLabel}
          >
            {copy.legal.privacy.label}
          </Link>
        </HStack>
      </VStack>
    </AppShell>
  );
}
