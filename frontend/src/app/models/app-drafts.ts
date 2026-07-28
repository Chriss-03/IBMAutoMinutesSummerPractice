import { ActionItemStatus, CreateAttendeeRequest } from './autominutes.models';

export interface MeetingDraft {
  title: string;
  meetingDateTime: string;
  durationMinutes: number;
  description: string;
  transcript: string;
  attendees: CreateAttendeeRequest[];
}

export interface MeetingEditDraft {
  title: string;
  meetingDateTime: string;
  durationMinutes: number;
  description: string;
}

export interface AttendeeEditDraft {
  name: string;
  email: string;
  role: string;
}

export interface ActionItemEditDraft {
  description: string;
  proposedAssignee: string;
  deadline: string;
  status: ActionItemStatus;
}

export interface PromptTemplateDraft {
  id: string | null;
  name: string;
  promptText: string;
  active: boolean;
}

export const ACTION_STATUSES: ActionItemStatus[] = ['OPEN', 'IN_PROGRESS', 'DONE', 'UNKNOWN'];

export const SAMPLE_TRANSCRIPT = 'Andrei: We need the AutoMinutes dashboard ready by Friday.\nTony: I will finish the frontend meeting form and connect it to the backend by Thursday.\nIoana: I will test the transcript upload flow tomorrow.\nAndrei: Decision: we will demo the app next Monday if QA passes.\nTony: I also need to display the generated summary and action items in the frontend.\nAndrei: Good. Tony, please finish the frontend integration by Friday.\nIoana: I will send the QA report by Monday morning.';

export function createEmptyAttendeeDraft(): CreateAttendeeRequest {
  return { name: '', email: '', role: '' };
}

export function createEmptyAttendeeEditDraft(): AttendeeEditDraft {
  return { name: '', email: '', role: '' };
}

export function createEmptyMeetingDraft(): MeetingDraft {
  return {
    title: '',
    meetingDateTime: defaultDateTimeLocal(),
    durationMinutes: 60,
    description: '',
    transcript: '',
    attendees: [createEmptyAttendeeDraft()]
  };
}

export function createEmptyMeetingEditDraft(): MeetingEditDraft {
  return {
    title: '',
    meetingDateTime: defaultDateTimeLocal(),
    durationMinutes: 60,
    description: ''
  };
}

export function createEmptyActionEditDraft(): ActionItemEditDraft {
  return {
    description: '',
    proposedAssignee: '',
    deadline: '',
    status: 'OPEN'
  };
}

export function createEmptyPromptDraft(): PromptTemplateDraft {
  return {
    id: null,
    name: 'Meeting minutes extractor',
    promptText: '',
    active: true
  };
}

export function defaultDateTimeLocal(): string {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function toDateTimeLocal(value: string): string {
  return value?.slice(0, 16) ?? defaultDateTimeLocal();
}
