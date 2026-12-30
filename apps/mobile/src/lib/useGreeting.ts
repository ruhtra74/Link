import { useEffect, useState } from 'react';

import { fill } from '../i18n';
import { dayPart, pickGreeting, type DayPart } from './greeting';

const currentPart = () => dayPart(new Date().getHours());

/**
 * Salutation pour `name`. Elle reste la même tant que le moment de la journée ne change pas
 * (pas de changement à chaque affichage), et suit l'heure si l'application reste ouverte.
 */
export function useGreeting(name: string): string {
  const [state, setState] = useState<{ part: DayPart; template: string }>(() => {
    const part = currentPart();
    return { part, template: pickGreeting(part) };
  });
  useEffect(() => {
    const timer = setInterval(() => {
      const part = currentPart();
      setState((s) => (s.part === part ? s : { part, template: pickGreeting(part) }));
    }, 60_000);
    return () => clearInterval(timer);
  }, []);
  return fill(state.template, { name });
}
