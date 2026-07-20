import {useCallback, useEffect, useRef, useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Switch} from '@astryxdesign/core/Switch';
import {VStack} from '@astryxdesign/core/VStack';
import {copy} from './copy';

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
type Arrangement = 'alphabetical' | 'mixed';
type BestTimes = Partial<Record<Arrangement, number>>;

const bestTimesStorageKey = 'einer-fehlt:best-times';
const sensoryStorageKey = 'einer-fehlt:sensory-feedback';
const hintStorageKey = 'einer-fehlt:hint-seen';

function loadBestTimes(): BestTimes {
  try {
    return JSON.parse(localStorage.getItem(bestTimesStorageKey) ?? '{}') as BestTimes;
  } catch {
    return {};
  }
}

function formatTime(milliseconds: number) {
  return `${new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(milliseconds / 1000)} s`;
}

function playFeedback(kind: 'correct' | 'error') {
  try {
    const audioContext = new AudioContext();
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
    oscillator.addEventListener('ended', () => void audioContext.close());
  } catch {
    // Audio feedback is progressive enhancement.
  }
  navigator.vibrate?.(kind === 'error' ? 40 : [20, 30, 20]);
}

function shuffle(letters: string[]) {
  const shuffled = [...letters];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex]!,
      shuffled[index]!,
    ];
  }
  return shuffled;
}

function createGrid(missingLetter: string, arrangement: Arrangement) {
  const visibleLetters = alphabet.filter((letter) => letter !== missingLetter);
  return arrangement === 'mixed' ? shuffle(visibleLetters) : visibleLetters;
}

export function App() {
  const [arrangement, setArrangement] = useState<Arrangement>();
  const [missingLetters, setMissingLetters] = useState<string[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [gridLetters, setGridLetters] = useState<string[]>();
  const [feedback, setFeedback] = useState('');
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [answer, setAnswer] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [revelations, setRevelations] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [searchTime, setSearchTime] = useState(0);
  const [bestTimes, setBestTimes] = useState<BestTimes>(loadBestTimes);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isRecordEligible, setIsRecordEligible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [hasSensoryFeedback, setHasSensoryFeedback] = useState(
    () => localStorage.getItem(sensoryStorageKey) !== 'false',
  );
  const [hasSeenHint, setHasSeenHint] = useState(
    () => localStorage.getItem(hintStorageKey) === 'true',
  );
  const roundStartedAt = useRef(0);
  const currentRoundSearchTime = useRef(0);
  const totalSearchTime = useRef(0);

  const startGame = (nextArrangement: Arrangement) => {
    const nextMissingLetters = shuffle(alphabet).slice(0, 10);
    const firstMissingLetter = nextMissingLetters[0]!;
    setArrangement(nextArrangement);
    setMissingLetters(nextMissingLetters);
    setRoundIndex(0);
    setFailedAttempts(0);
    setRevelations(0);
    setIsFinished(false);
    setIsNewBest(false);
    setIsRecordEligible(true);
    setIsPaused(false);
    setSearchTime(0);
    currentRoundSearchTime.current = 0;
    totalSearchTime.current = 0;
    setFeedback('');
    setHasSeenHint(true);
    localStorage.setItem(hintStorageKey, 'true');
    setGridLetters(createGrid(firstMissingLetter, nextArrangement));
  };

  useEffect(() => {
    if (gridLetters && !isCelebrating && !isFinished && !isPaused) {
      roundStartedAt.current = Date.now();
    }
  }, [gridLetters, isCelebrating, isFinished, isPaused, roundIndex]);

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (
        document.visibilityState === 'hidden' &&
        gridLetters &&
        !isCelebrating &&
        !isFinished &&
        !isPaused
      ) {
        currentRoundSearchTime.current += Date.now() - roundStartedAt.current;
        setIsPaused(true);
      }
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () =>
      document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, [gridLetters, isCelebrating, isFinished, isPaused]);

  const completeRound = useCallback(
    (message: string, currentRoundWasRevealed = false) => {
      if (!arrangement) return;
      setFeedback(message);
      setIsCelebrating(true);
      window.setTimeout(() => {
        const nextRoundIndex = roundIndex + 1;
        const nextMissingLetter = missingLetters[nextRoundIndex];
        if (nextMissingLetter) {
          currentRoundSearchTime.current = 0;
          setRoundIndex(nextRoundIndex);
          setGridLetters(createGrid(nextMissingLetter, arrangement));
          setFeedback('');
          setIsCelebrating(false);
        } else {
          const finalSearchTime = totalSearchTime.current;
          const isEligible =
            failedAttempts === 0 &&
            revelations === 0 &&
            !currentRoundWasRevealed;
          const previousBest = bestTimes[arrangement];
          const hasNewBest =
            isEligible &&
            (previousBest === undefined || finalSearchTime < previousBest);
          setSearchTime(finalSearchTime);
          setIsRecordEligible(isEligible);
          setIsNewBest(hasNewBest);
          if (hasNewBest) {
            setBestTimes((currentBestTimes) => {
              const nextBestTimes = {
                ...currentBestTimes,
                [arrangement]: finalSearchTime,
              };
              localStorage.setItem(
                bestTimesStorageKey,
                JSON.stringify(nextBestTimes),
              );
              return nextBestTimes;
            });
          }
          setIsCelebrating(false);
          setIsFinished(true);
        }
      }, 800);
    },
    [
      arrangement,
      bestTimes,
      failedAttempts,
      missingLetters,
      revelations,
      roundIndex,
    ],
  );

  const submitAnswer = useCallback(
    (letter: string) => {
      if (!arrangement || isCelebrating || isFinished || isPaused) return;
      const missingLetter = missingLetters[roundIndex];
      if (!missingLetter) return;

      if (letter !== missingLetter) {
        setFailedAttempts((count) => count + 1);
        setFeedback(copy.answer.wrong(letter));
        if (hasSensoryFeedback) playFeedback('error');
        return;
      }

      const roundSearchTime =
        currentRoundSearchTime.current + Date.now() - roundStartedAt.current;
      currentRoundSearchTime.current = 0;
      totalSearchTime.current += roundSearchTime;
      setSearchTime(totalSearchTime.current);
      if (hasSensoryFeedback) playFeedback('correct');
      completeRound(copy.answer.correct(letter));
    },
    [
      arrangement,
      completeRound,
      isCelebrating,
      isFinished,
      isPaused,
      hasSensoryFeedback,
      missingLetters,
      roundIndex,
    ],
  );

  const revealSolution = () => {
    const missingLetter = missingLetters[roundIndex];
    if (!missingLetter || isCelebrating || isPaused) return;
    setRevelations((count) => count + 1);
    completeRound(copy.answer.revealed(missingLetter), true);
  };

  const switchArrangement = () => {
    setArrangement(undefined);
    setGridLetters(undefined);
    setMissingLetters([]);
    setIsFinished(false);
    setFeedback('');
  };

  const resumeGame = () => {
    roundStartedAt.current = Date.now();
    setIsPaused(false);
  };

  const changeSensoryFeedback = (isEnabled: boolean) => {
    setHasSensoryFeedback(isEnabled);
    localStorage.setItem(sensoryStorageKey, String(isEnabled));
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      const letter = event.key.toUpperCase();
      if (/^[A-Z]$/.test(letter)) submitAnswer(letter);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [submitAnswer]);

  const handleAnswerChange = (value: string) => {
    const letter = value.toUpperCase().match(/[A-Z]/)?.[0];
    setAnswer('');
    if (letter) submitAnswer(letter);
  };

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
        {isPaused ? (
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
        ) : isFinished ? (
          <VStack gap={4} hAlign="center" aria-live="polite">
            <Heading level={2} justify="center">
              {copy.result.title}
            </Heading>
            <Text type="large" hasTabularNumbers>
              {copy.result.failedAttempts(failedAttempts)}
            </Text>
            <Text type="large" hasTabularNumbers>
              {copy.result.revelations(revelations)}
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
                onClick={() => arrangement && startGame(arrangement)}
                size="lg"
                variant="primary"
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
              {copy.round(roundIndex + 1)}
            </Text>
            <Grid
              aria-label={copy.gridLabel}
              className="letter-grid"
              columns={5}
              gap={2}
              role="list"
              width="100%"
            >
              {gridLetters.map((letter) => (
                <Card
                  className="letter-card"
                  key={letter}
                  padding={0}
                  role="listitem"
                >
                  <Text className="letter" weight="bold">
                    {letter}
                  </Text>
                </Card>
              ))}
            </Grid>
            <TextInput
              label={copy.answer.label}
              onChange={handleAnswerChange}
              placeholder={copy.answer.placeholder}
              size="lg"
              value={answer}
            />
            <Button
              isDisabled={isCelebrating}
              label={copy.answer.reveal}
              onClick={revealSolution}
              size="sm"
              variant="ghost"
            />
            <Text
              aria-live="assertive"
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
              variant="primary"
            />
            <Button
              label={copy.arrangements.mixed}
              onClick={() => startGame('mixed')}
              size="lg"
              variant="secondary"
            />
          </Grid>
        )}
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
      </VStack>
    </AppShell>
  );
}
