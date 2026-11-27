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

export type BrushSize = 2 | 6 | 12 | 24;

export type BrushColor =
{
  name: string;
  value: string;
};

export type BrushTool = 'brush' | 'eraser';

export type CoachResult =
{
  grade: number;
  strengths: string;
  tips: string[];
};

export type CoachState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'streaming'; text: string }
  | { status: 'success'; result: CoachResult; text: string }
  | { status: 'error'; message: string };
