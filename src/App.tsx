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
import {fetchLeaderboard, submitScore} from './api';
import {APP_VERSION} from './version';

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
type GamePhase = 'selection' | 'playing' | 'celebrating' | 'paused' | 'finished';
type SubmitStatus =
  | {kind: 'idle'}
  | {kind: 'submitting'}
  | {kind: 'submitted'; rang: number}
  | {kind: 'error'; message: string};

const celebrationDelayMs = 800;

const emptyLeaderboard: LeaderboardView = {alphabetical: [], mixed: []};

function loadSensoryFeedback(): boolean {
  return localGameStorage.sensory.read();
}

function formatTime(milliseconds: number) {
  return `${new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(milliseconds / 1000)} s`;
}

function playFeedback(kind: 'correct' | 'error') {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!Ctor) return;
    audioContext ??= new Ctor();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = kind === 'error' ? 200 : 660;
    gain.gain.value = 0.05;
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
  const [isRecordEligible, setIsRecordEligible] = useState(true);
  const [hasSensoryFeedback, setHasSensoryFeedback] = useState(
    loadSensoryFeedback,
  );
  const [hasSeenHint, setHasSeenHint] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardView>(
    emptyLeaderboard,
  );
  const [leaderboardError, setLeaderboardError] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>({kind: 'idle'});
  const [submitName, setSubmitName] = useState('');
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

  // Bestenliste beim Mount laden — schlägt fehl → leer + Fehler-Flag.
  // ponytail: Empty- und Error-String haben bewusst identische Höhe (gleiche
  // Wortzahl), damit der spätere Wechsel keinen Layout-Shift erzeugt.
  useEffect(() => {
    let cancelled = false;
    fetchLeaderboard().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setLeaderboard(result.view);
        setLeaderboardError(false);
      } else {
        setLeaderboardError(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const reloadLeaderboard = useCallback(async () => {
    const result = await fetchLeaderboard();
    if (result.ok) {
      setLeaderboard(result.view);
      setLeaderboardError(false);
    } else {
      setLeaderboardError(true);
    }
  }, []);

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
      timer,
      alphabet,
      random: () => Math.random(),
    });
    partie.current = neuePartie;
    setPartieZustand(neuePartie.zustand());
    setSearchTime(0);
    setIsRecordEligible(true);
    setFeedback('');
    setHasSeenHint(true);
    setSubmitStatus({kind: 'idle'});
    setSubmitName('');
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
      // Backend akzeptiert 500–300000 ms (5 Min). Zu langsame Partien sind
      // zwar spielbar, aber nicht rekordfähig — das submit-Formular wird
      // dann gar nicht erst angezeigt (gleiche Anzeige wie bei Fehlversuchen).
      // ponytail: 300_000 wird hier mit backend/app.py:MAX_SUCHZEIT_MS
      // synchron gehalten; Spec-Bruch wenn driftet.
      setIsRecordEligible(
        resultat.rekordFaehig &&
          resultat.partSuchzeitMs >= 500 &&
          resultat.partSuchzeitMs <= 300_000,
      );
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
    setSubmitStatus({kind: 'idle'});
    setSubmitName('');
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

  const handleSubmitScore = useCallback(async () => {
    if (!anordnung) return;
    const trimmed = submitName.trim();
    if (trimmed.length === 0) return;
    setSubmitStatus({kind: 'submitting'});
    const result = await submitScore({
      name: trimmed,
      anordnung,
      suchzeit_ms: searchTime,
      fehlversuche,
      aufloesungen,
    });
    if (!result.ok) {
      if (result.error.kind === 'offline') {
        setSubmitStatus({kind: 'error', message: copy.submit.errorOffline});
      } else if (result.error.kind === 'http' && result.error.status === 422) {
        setSubmitStatus({
          kind: 'error',
          message: result.error.grund
            ? `Eintrag nicht möglich: ${result.error.grund}`
            : copy.submit.error422,
        });
      } else {
        setSubmitStatus({kind: 'error', message: copy.submit.errorNetwork});
      }
      return;
    }
    setSubmitStatus({kind: 'submitted', rang: result.data.rang});
    void reloadLeaderboard();
  }, [
    anordnung,
    aufloesungen,
    fehlversuche,
    reloadLeaderboard,
    searchTime,
    submitName,
  ]);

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

  const renderSubmitBlock = () => {
    if (!isRecordEligible) {
      return (
        <Text className="submit-not-eligible" color="secondary">
          {copy.result.notEligible}
        </Text>
      );
    }
    if (submitStatus.kind === 'submitted') {
      return (
        <Text
          aria-live="polite"
          className="submit-success"
          weight="bold"
        >
          {copy.submit.submitted(submitStatus.rang)}
        </Text>
      );
    }
    const submitting = submitStatus.kind === 'submitting';
    const disabled = submitting || submitName.trim().length === 0;
    const errorMessage =
      submitStatus.kind === 'error' ? submitStatus.message : null;
    return (
      <VStack className="submit-form" gap={2} hAlign="stretch">
        <TextInput
          hasAutoFocus
          isLabelHidden
          label={copy.submit.nameLabel}
          maxLength={32}
          onChange={setSubmitName}
          placeholder={copy.submit.namePlaceholder}
          size="lg"
          value={submitName}
        />
        <Button
          className="submit-button"
          isDisabled={disabled}
          label={submitting ? copy.submit.submitting : copy.submit.button}
          onClick={handleSubmitScore}
          size="lg"
          variant="primary"
        />
        {errorMessage !== null ? (
          <Text
            aria-live="assertive"
            className="submit-error"
            color="secondary"
            role="alert"
          >
            {errorMessage}
          </Text>
        ) : null}
      </VStack>
    );
  };

  return (
    <AppShell
      className="game-shell"
      contentPadding={0}
      height="fill"
      mobileNav={false}
      variant="surface"
    >
      <div className="page-rail">
        <header
          className={
            gridLetters
              ? 'masthead masthead--with-round'
              : 'masthead masthead--selection'
          }
        >
          <div className="masthead-titles">
            <Heading
              className="masthead-title"
              justify="start"
              level={1}
              type="display-1"
            >
              {copy.title}
            </Heading>
            {!gridLetters ? (
              <>
                <Text className="masthead-kicker">
                  {copy.introduction}
                </Text>
                {!hasSeenHint ? (
                  <Text className="first-hint" weight="bold">
                    {copy.firstHint}
                  </Text>
                ) : null}
              </>
            ) : null}
          </div>
          {gridLetters ? (
            <Text
              aria-live="polite"
              className="round-plaque is-active"
              type="label"
              weight="bold"
            >
              {copy.round(arrangementLabel, roundIndex)}
            </Text>
          ) : (
            <span aria-hidden className="round-plaque">
              {'\u00a0'}
            </span>
          )}
        </header>

        <div className="sensory-row">
          <Switch
            label={copy.sensoryFeedback}
            onChange={changeSensoryFeedback}
            value={hasSensoryFeedback}
          />
        </div>

        {phase === 'paused' ? (
          <VStack
            aria-live="assertive"
            className="pause-card"
            gap={3}
            hAlign="center"
          >
            <Heading justify="center" level={2}>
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
            <Button
              aria-label={copy.game.abandonLabel}
              className="abandon-action"
              label={copy.game.abandon}
              onClick={switchArrangement}
              size="sm"
              variant="ghost"
            />
          </VStack>
        ) : phase === 'finished' ? (
          <VStack
            aria-live="polite"
            className="result-card"
            gap={3}
            hAlign="center"
          >
            <Heading justify="center" level={2}>
              {copy.result.title}
            </Heading>
            <dl className="result-stats">
              <Text
                className="result-stat"
                hasTabularNumbers
                type="large"
                weight="semibold"
              >
                <span className="result-stat-label">{`Fehlversuche: ${fehlversuche}`}</span>
              </Text>
              <Text
                className="result-stat"
                hasTabularNumbers
                type="large"
                weight="semibold"
              >
                <span className="result-stat-label">{`Auflösungen: ${aufloesungen}`}</span>
              </Text>
              <Text
                className="result-stat"
                hasTabularNumbers
                type="large"
                weight="semibold"
              >
                <span className="result-stat-label">{`Suchzeit: ${formatTime(searchTime)}`}</span>
              </Text>
            </dl>
            {renderSubmitBlock()}
            <Grid className="result-actions" columns={2} gap={3} width="100%">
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
            <Center className="specimen-stage" width="100%">
              <Center className="grid-frame" width="100%">
                <Grid
                  aria-label={copy.gridLabel}
                  className={
                    isCelebrating
                      ? 'letter-grid is-celebrating'
                      : 'letter-grid'
                  }
                  columns={5}
                  gap={2}
                  role="list"
                  width="100%"
                >
                  {gridLetters.map((letter) => (
                    <Center
                      className="letter-card"
                      key={letter}
                      role="listitem"
                    >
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
                    <Heading
                      aria-hidden
                      className="reward-letter"
                      level={2}
                    >
                      {fehlenderBuchstabe}
                    </Heading>
                  </Center>
                ) : null}
              </Center>
            </Center>
            <div className="response">
              <TextInput
                key={roundIndex}
                hasAutoFocus
                className="response-input"
                label={copy.answer.label}
                onChange={handleAnswerChange}
                placeholder={copy.answer.placeholder}
                size="lg"
                value=""
              />
              <Button
                className="reveal-action"
                isDisabled={isCelebrating}
                label={copy.answer.reveal}
                onClick={revealSolution}
                size="sm"
                variant="ghost"
              />
              <Button
                aria-label={copy.game.abandonLabel}
                className="abandon-action"
                isDisabled={isCelebrating}
                label={copy.game.abandon}
                onClick={switchArrangement}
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
            </div>
          </VStack>
        ) : (
          <Grid
            className="arrangement-grid"
            columns={2}
            gap={3}
            width="100%"
          >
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
          <Leaderboard loadError={leaderboardError} view={leaderboard} />
        ) : null}

        <footer className="colophon">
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
          <Text
            aria-label={`Version ${APP_VERSION}`}
            className="colophon-version"
            color="secondary"
          >
            {`v${APP_VERSION}`}
          </Text>
        </footer>
      </div>
    </AppShell>
  );
}

// AudioContext wird beim ersten Feedback-Versuch erzeugt (Browser-Policy:
// ohne User-Activation darf nichts abgespielt werden).
let audioContext: AudioContext | undefined;
