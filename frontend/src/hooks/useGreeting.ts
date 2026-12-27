import { useMemo } from 'react';

export interface GreetingCopy {
  salutation: string;
  subtitle: string;
}

export function getGreetingForHour(hour: number): GreetingCopy {
  if (hour >= 5 && hour < 12) {
    return {
      salutation: 'Good morning',
      subtitle: 'Take the first minute slowly. There is no rush here.',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      salutation: 'Good afternoon',
      subtitle: 'A quiet pause in the middle of the day is always allowed.',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      salutation: 'Good evening',
      subtitle: 'You can set down whatever followed you home for a moment.',
    };
  }
  return {
    salutation: 'Quiet night',
    subtitle: 'If today still feels loud, you are welcome to rest right here.',
  };
}

export function useGreeting(): GreetingCopy {
  return useMemo(() => getGreetingForHour(new Date().getHours()), []);
}
