import type { CoachFeedback } from './types';

const TIP_PATTERN = /^-(?:\s+|$)/;

/*
*****************************************************************************
*                              parseCoachText                               *
* ------------------------------------------------------------------------- *
* Splits the coach text into the praise paragraph and the tip lines.        *
* Returns: The strengths text and the list of tips so the panel can render  *
* them.                                                                     *
*****************************************************************************
*/
export function parseCoachText(text: string): CoachFeedback
{
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const tips = lines
    .filter((line) => TIP_PATTERN.test(line))
    .map((line) => line.replace(TIP_PATTERN, '').trim())
    .filter(Boolean);

  const strengths = lines
    .filter((line) => !TIP_PATTERN.test(line))
    .join(' ');

  return { strengths, tips };
}
