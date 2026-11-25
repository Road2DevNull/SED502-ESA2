export type Feedback = 'close' | 'wrong' | 'accepted';

export type GuessStatus = 'idle' | 'drawing' | 'solved';

export type Guess =
{
  guess: string;
  explanation: string;
  feedback?: Feedback;
};

export type Round =
{
  word: string;
  startedAt: string;
  solved: boolean;
  guesses: Guess[];
};

export type WordInfo =
{
  word: string;
  type: string;
  definition: string;
  example: string | null;
};
