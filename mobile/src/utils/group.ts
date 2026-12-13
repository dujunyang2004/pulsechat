import { plural } from './plural';

/** "3 участника · 3 位成员" */
export const groupMemberLabel = (count: number): string =>
  `${count} ${plural(count, 'участник', 'участника', 'участников')} · ${count} 位成员`;

/** Mirrors the backend: two words -> their initials, otherwise first two chars. */
export const groupInitials = (title: string): string => {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (title.trim().slice(0, 2) || '?').toUpperCase();
};
