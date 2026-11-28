import { useEffect } from 'react';

const TITLE_SUFFIX = 'pAIn-t';
const DESCRIPTION_SELECTOR = 'meta[name="description"]';

/*
*****************************************************************************
*                               usePageMeta                                 *
* ------------------------------------------------------------------------- *
* Sets the document title and description for the page that is mounted.     *
* Returns: Nothing because the hook only updates the page metadata as a     *
* side effect.                                                              *
*****************************************************************************
*/
export function usePageMeta(title: string, description: string): void
{
  useEffect(() =>
  {
    document.title = `${title} · ${TITLE_SUFFIX}`;
  }, [title]);

  useEffect(() =>
  {
    const descriptionElement = document.querySelector<HTMLMetaElement>(DESCRIPTION_SELECTOR);

    if (descriptionElement)
    {
      descriptionElement.content = description;
    }
  }, [description]);
}
