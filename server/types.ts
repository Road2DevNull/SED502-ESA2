export type Feedback = 'close' | 'wrong' | 'accepted';

export type HistoryEntry =
{
  guess: string;
  feedback?: Feedback;
};

export type RoundGuess =
{
  guess: string;
  explanation: string;
  feedback?: Feedback;
};

export type RoundInput =
{
  word: string;
  image: string | null;
  guesses: RoundGuess[];
  startedAt: string | null;
  solved: boolean;
};

export type StreamEvent =
  | { type: 'guess'; guess: string }
  | { type: 'grade'; grade: number }
  | { type: 'text'; text: string }
  | { type: 'done' }
  | { type: 'error'; error: string };

export type ErrorResponse =
{
  error: string;
};

export type WordInfo =
{
  word: string;
  type: string;
  definition: string;
  example: string | null;
};
