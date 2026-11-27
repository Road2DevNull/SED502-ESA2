export type GuessRequest =
{
  drawing: string;
};

export type GuessResponse =
{
  guess: string;
};

export type ErrorResponse =
{
  error: string;
};

export type HealthResponse =
{
  status: 'ok';
};

export type StoredGuess =
{
  guess: string;
  explanation: string;
  feedback?: 'close' | 'wrong' | 'accepted';
};

export type StoredRound =
{
  word: string;
  startedAt: string;
  solved: boolean;
  guesses: StoredGuess[];
};

export type WordInfo =
{
  word: string;
  type: string;
  definition: string;
  example: string | null;
};

export type CoachRequest =
{
  drawing: string;
};

export type CoachGrade =
{
  grade: number;
  strengths: string;
  tips: string[];
};

export type CoachEvent =
  | { type: 'text'; text: string }
  | ({ type: 'grade' } & CoachGrade)
  | { type: 'done' }
  | { type: 'error'; error: string };
