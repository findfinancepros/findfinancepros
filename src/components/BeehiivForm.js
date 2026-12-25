'use client';

import { useEffect, useRef } from 'react';
import { BEEHIIV_LOADER_SRC } from '@/lib/newsletter/config';

/**
 * Mounts beehiiv's own subscribe form. beehiiv's loader draws the form where
 * its script tag sits, so the tag is added here on the client rather than
 * rendered by React, which would move a script to the page head.
 */
export default function BeehiivForm({ formId }) {
  const ref = useRef(null);

  useEffect(() => {
    const box = ref.current;
    if (!box || !formId) return undefined;
    const script = document.createElement('script');
    script.async = true;
    script.src = BEEHIIV_LOADER_SRC;
    script.setAttribute('data-beehiiv-form', formId);
    box.appendChild(script);
    return () => {
      box.replaceChildren();
    };
  }, [formId]);

  return <div ref={ref} className="min-h-[52px]" />;
}
