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
