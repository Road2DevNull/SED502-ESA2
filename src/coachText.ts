const GRADE_LABELS: Record<number, string> =
{
  1: 'sehr gut',
  2: 'gut',
  3: 'befriedigend',
  4: 'ausreichend',
  5: 'mangelhaft',
  6: 'ungenügend',
};

/*
*****************************************************************************
*                                 gradeLabel                                *
* ------------------------------------------------------------------------- *
* Turns a school grade into its German word.                                *
* Returns: The word for the grade, or an empty string for an unknown grade. *
*****************************************************************************
*/
export function gradeLabel(grade: number): string
{
  return GRADE_LABELS[grade] ?? '';
}

/*
*****************************************************************************
*                                  cleanTips                                *
* ------------------------------------------------------------------------- *
* Trims the coach tips and removes the empty ones.                          *
* Returns: The tips that have visible text, in their original order.        *
*****************************************************************************
*/
export function cleanTips(tips: string[]): string[]
{
  return tips.map((tip) => tip.trim()).filter((tip) => tip.length > 0);
}
