export type Feedback = 'close' | 'wrong' | 'accepted';

export type Guess =
{
  guess: string;
  explanation: string;
  feedback?: Feedback;
};

export type Round =
{
  id: string;
  word: string;
  startedAt: string | null;
  finishedAt: string;
  solved: boolean;
  guesses: Guess[];
  hasImage: boolean;
};

export type CoachFeedback =
{
  strengths: string;
  tips: string[];
};

export type CoachState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'streaming'; grade: number; text: string }
  | { status: 'success'; grade: number; text: string }
  | { status: 'error'; message: string };

export type WordInfo =
{
  word: string;
  type: string;
  definition: string;
  example: string | null;
};
