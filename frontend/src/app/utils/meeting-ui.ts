import { ActionItemStatus, ProcessingStatus } from '../models/autominutes.models';

export function statusClass(status: ProcessingStatus | ActionItemStatus | string | null | undefined): string {
  return (status ?? 'pending').toLowerCase().replace('_', '-');
}

export function initials(value: string | null | undefined): string {
  const words = (value ?? '').trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return 'AM';
  }

  return words.slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');
}

export function lines(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(/\n|•|;/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function timeValue(value: string): number {
  return new Date(value).getTime() || 0;
}

