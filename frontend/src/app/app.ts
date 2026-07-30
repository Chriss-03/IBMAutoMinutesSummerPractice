import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { GeneratedMinutesComponent } from './components/generated-minutes/generated-minutes';
import { HeroComponent } from './components/hero/hero';
import { MeetingComposerComponent } from './components/meeting-composer/meeting-composer';
import { MeetingDetailComponent } from './components/meeting-detail/meeting-detail';
import { MeetingListComponent } from './components/meeting-list/meeting-list';
import { MessageStackComponent } from './components/message-stack/message-stack';
import { PromptTemplateComponent } from './components/prompt-template/prompt-template';
import {
  ACTION_STATUSES,
  ActionItemEditDraft,
  AttendeeEditDraft,
  MeetingDraft,
  MeetingEditDraft,
  PromptTemplateDraft,
  SAMPLE_TRANSCRIPT,
  createEmptyActionEditDraft,
  createEmptyAttendeeEditDraft,
  createEmptyAttendeeDraft,
  createEmptyMeetingDraft,
  createEmptyMeetingEditDraft,
  createEmptyPromptDraft,
  toDateTimeLocal
} from './models/app-drafts';
import {
  AIResultResponse,
  ActionItemResponse,
  ActionItemStatus,
  AttendeeResponse,
  CreateAttendeeRequest,
  CreateMeetingRequest,
  ErrorResponse,
  MeetingResponse,
  PromptTemplateRequest,
  PromptTemplateResponse,
  UpdateActionItemRequest,
  UpdateAttendeeRequest,
  UpdateMeetingRequest
} from './models/autominutes.models';
import { AutominutesApiService } from './services/autominutes-api.service';
import { timeValue } from './utils/meeting-ui';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    GeneratedMinutesComponent,
    HeroComponent,
    MeetingComposerComponent,
    MeetingDetailComponent,
    MeetingListComponent,
    MessageStackComponent,
    PromptTemplateComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly api = inject(AutominutesApiService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly actionStatuses: ActionItemStatus[] = ACTION_STATUSES;
  readonly sampleTranscript = SAMPLE_TRANSCRIPT;

  meetings: MeetingResponse[] = [];
  attendees: AttendeeResponse[] = [];
  actionItems: ActionItemResponse[] = [];
  resultHistory: AIResultResponse[] = [];

  selectedMeeting: MeetingResponse | null = null;
  latestResult: AIResultResponse | null = null;
  activePrompt: PromptTemplateResponse | null = null;

  meetingDraft: MeetingDraft = createEmptyMeetingDraft();
  meetingEditDraft: MeetingEditDraft = createEmptyMeetingEditDraft();
  attendeeDraft: CreateAttendeeRequest = createEmptyAttendeeDraft();
  attendeeEditDraft: AttendeeEditDraft = createEmptyAttendeeEditDraft();
  actionEditDraft: ActionItemEditDraft = createEmptyActionEditDraft();
  promptDraft: PromptTemplateDraft = createEmptyPromptDraft();
  transcriptDraft = '';

  activePage: 'create' | 'meetings' | 'prompt' = 'create';
  
  loadingMeetings = false;
  loadingDetail = false;
  savingMeeting = false;
  savingTranscript = false;
  savingAttendeeId: string | null = null;
  editingAttendeeId: string | null = null;
  processingMeetingId: string | null = null;
  savingActionId: string | null = null;
  editingActionId: string | null = null;
  savingPrompt = false;

  errorMessage = '';
  successMessage = '';

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadMeetings(), this.loadActivePrompt()]);
  }

  async loadMeetings(): Promise<void> {
    this.loadingMeetings = true;
    this.errorMessage = '';
    this.refreshView();

    try {
      const meetings = await firstValueFrom(this.api.getMeetings());
      this.meetings = meetings.sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt));

      if (this.selectedMeeting) {
        const refreshed = this.meetings.find((meeting) => meeting.id === this.selectedMeeting?.id);

        if (refreshed) {
          this.selectedMeeting = refreshed;
          this.syncMeetingEditDraft(refreshed);
        } else {
          this.clearSelectedMeeting();
          if (this.meetings.length > 0) {
            await this.selectMeeting(this.meetings[0]);
          }
        }
      } else if (this.meetings.length > 0) {
        await this.selectMeeting(this.meetings[0]);
      }
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not load meetings. Check that the backend is running on port 8080.');
    } finally {
      this.loadingMeetings = false;
      this.refreshView();
    }
  }

  async selectMeeting(meeting: MeetingResponse): Promise<void> {
    const meetingId = meeting.id;

    this.selectedMeeting = meeting;
    this.syncMeetingEditDraft(meeting);
    this.loadingDetail = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.editingActionId = null;
    this.editingAttendeeId = null;

    this.attendees = [];
    this.transcriptDraft = '';
    this.latestResult = null;
    this.resultHistory = [];
    this.actionItems = [];

    try {
      await Promise.allSettled([
        this.loadAttendeesForMeeting(meetingId),
        this.loadTranscriptForMeeting(meetingId),
        this.loadLatestResultForMeeting(meetingId),
        this.loadResultHistoryForMeeting(meetingId),
        this.loadActionItemsForMeeting(meetingId)
      ]);
    } finally {
      if (this.selectedMeeting?.id === meetingId) {
        this.loadingDetail = false;
      }
      this.refreshView();
    }
  }

  async createMeeting(processAfterCreate: boolean): Promise<void> {
    if (this.savingMeeting || this.processingMeetingId) {
      return;
    }

    if (!this.meetingDraft.title.trim()) {
      this.errorMessage = 'Meeting title is required.';
      return;
    }

    if (!this.meetingDraft.meetingDateTime) {
      this.errorMessage = 'Meeting date and time are required.';
      return;
    }

    if (!this.meetingDraft.durationMinutes || this.meetingDraft.durationMinutes < 1) {
      this.errorMessage = 'Meeting duration must be at least 1 minute.';
      return;
    }

    this.savingMeeting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const request: CreateMeetingRequest = {
      title: this.meetingDraft.title.trim(),
      meetingDateTime: this.meetingDraft.meetingDateTime,
      durationMinutes: this.meetingDraft.durationMinutes,
      description: this.meetingDraft.description.trim()
    };

    try {
      const created = await firstValueFrom(this.api.createMeeting(request));
      const attendees = this.meetingDraft.attendees.filter((attendee) => attendee.name.trim());

      for (const attendee of attendees) {
        await firstValueFrom(this.api.addAttendee(created.id, {
          name: attendee.name.trim(),
          email: attendee.email.trim(),
          role: attendee.role.trim()
        }));
      }

      if (this.meetingDraft.transcript.trim()) {
        await firstValueFrom(this.api.saveTranscript(created.id, { content: this.meetingDraft.transcript.trim() }));
      }

      await this.loadMeetings();
      const selected = this.meetings.find((meeting) => meeting.id === created.id) ?? created;
      await this.selectMeeting(selected);

      if (processAfterCreate && this.meetingDraft.transcript.trim()) {
        await this.processSelectedMeeting(false);
      } else {
        this.successMessage = 'Meeting saved.';
      }

      this.meetingDraft = createEmptyMeetingDraft();
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not create the meeting.');
    } finally {
      this.savingMeeting = false;
      this.refreshView();
    }
  }

  async saveSelectedMeeting(): Promise<void> {
    if (!this.selectedMeeting) {
      return;
    }

    if (!this.meetingEditDraft.title.trim()) {
      this.errorMessage = 'Meeting title is required.';
      return;
    }

    if (!this.meetingEditDraft.durationMinutes || this.meetingEditDraft.durationMinutes < 1) {
      this.errorMessage = 'Meeting duration must be at least 1 minute.';
      return;
    }

    const request: UpdateMeetingRequest = {
      title: this.meetingEditDraft.title.trim(),
      meetingDateTime: this.meetingEditDraft.meetingDateTime,
      durationMinutes: this.meetingEditDraft.durationMinutes,
      description: this.meetingEditDraft.description.trim()
    };

    this.savingMeeting = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const updated = await firstValueFrom(this.api.updateMeeting(this.selectedMeeting.id, request));
      this.selectedMeeting = updated;
      this.syncMeetingEditDraft(updated);
      await this.loadMeetings();
      this.successMessage = 'Meeting details updated.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not update the meeting.');
    } finally {
      this.savingMeeting = false;
    }
  }

  async deleteSelectedMeeting(): Promise<void> {
    if (!this.selectedMeeting) {
      return;
    }

    const meetingId = this.selectedMeeting.id;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await firstValueFrom(this.api.deleteMeeting(meetingId));
      this.selectedMeeting = null;
      this.latestResult = null;
      this.attendees = [];
      this.actionItems = [];
      this.resultHistory = [];
      this.transcriptDraft = '';
      await this.loadMeetings();
      this.successMessage = 'Meeting deleted.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not delete the meeting.');
    }
  }

  addDraftAttendee(): void {
    this.meetingDraft.attendees.push(createEmptyAttendeeDraft());
  }

  removeDraftAttendee(index: number): void {
    this.meetingDraft.attendees.splice(index, 1);

    if (this.meetingDraft.attendees.length === 0) {
      this.addDraftAttendee();
    }
  }

  useSampleTranscript(): void {
    this.meetingDraft.transcript = this.sampleTranscript;
  }

  useSampleForSelectedTranscript(): void {
    this.transcriptDraft = this.sampleTranscript;
  }

  async addAttendeeToSelectedMeeting(): Promise<void> {
    if (!this.selectedMeeting || !this.attendeeDraft.name.trim()) {
      this.errorMessage = 'Participant name is required.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    try {
      const attendee = await firstValueFrom(this.api.addAttendee(this.selectedMeeting.id, {
        name: this.attendeeDraft.name.trim(),
        email: this.attendeeDraft.email.trim(),
        role: this.attendeeDraft.role.trim()
      }));

      this.attendees = [...this.attendees, attendee];
      this.attendeeDraft = createEmptyAttendeeDraft();
      this.successMessage = 'Participant added.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not add the participant.');
    }
  }

  async removeAttendee(attendee: AttendeeResponse): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await firstValueFrom(this.api.deleteAttendee(attendee.id));
      this.attendees = this.attendees.filter((item) => item.id !== attendee.id);
      this.successMessage = 'Participant removed.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not remove the participant.');
    }
  }

  beginEditAttendee(attendee: AttendeeResponse): void {
    this.editingAttendeeId = attendee.id;
    this.attendeeEditDraft = {
      name: attendee.name,
      email: attendee.email ?? '',
      role: attendee.role ?? ''
    };
  }

  cancelEditAttendee(): void {
    this.editingAttendeeId = null;
    this.attendeeEditDraft = createEmptyAttendeeEditDraft();
  }

  async saveAttendeeEdit(payload: { attendee: AttendeeResponse; request: UpdateAttendeeRequest }): Promise<void> {
    const request: UpdateAttendeeRequest = {
      name: payload.request.name.trim(),
      email: payload.request.email.trim(),
      role: payload.request.role.trim()
    };

    if (!request.name) {
      this.errorMessage = 'Participant name is required.';
      return;
    }

    this.savingAttendeeId = payload.attendee.id;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const updated = await firstValueFrom(this.api.updateAttendee(payload.attendee.id, request));
      this.attendees = this.attendees.map((attendee) => attendee.id === updated.id ? updated : attendee);
      this.cancelEditAttendee();
      this.successMessage = 'Participant updated.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not update the participant.');
    } finally {
      this.savingAttendeeId = null;
      this.refreshView();
    }
  }

  async saveTranscript(): Promise<void> {
    if (!this.selectedMeeting) {
      return;
    }

    if (!this.transcriptDraft.trim()) {
      this.errorMessage = 'Transcript content is required.';
      return;
    }

    this.savingTranscript = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await firstValueFrom(this.api.saveTranscript(this.selectedMeeting.id, { content: this.transcriptDraft.trim() }));
      await this.loadMeetings();
      this.successMessage = 'Transcript saved.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not save the transcript.');
    } finally {
      this.savingTranscript = false;
      this.refreshView();
    }
  }

  async processSelectedMeeting(reprocess: boolean): Promise<void> {
    if (!this.selectedMeeting) {
      return;
    }

    if (!this.transcriptDraft.trim()) {
      this.errorMessage = 'Add a transcript before generating minutes.';
      return;
    }

    this.processingMeetingId = this.selectedMeeting.id;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await firstValueFrom(
        this.api.saveTranscript(this.selectedMeeting.id, { content: this.transcriptDraft.trim() }).pipe(timeout(30000))
      );
      const result = await firstValueFrom(
        (reprocess
          ? this.api.reprocessMeeting(this.selectedMeeting.id)
          : this.api.processMeeting(this.selectedMeeting.id)
        ).pipe(timeout(120000))
      );

      this.latestResult = result;
      this.actionItems = result.actionItems ?? [];
      await this.refreshSelectedMeeting();
      await this.refreshResultHistory();
      this.successMessage = reprocess ? 'Minutes regenerated.' : 'Minutes generated.';
    } catch (error) {
      await this.refreshSelectedMeeting();
      await this.refreshResultHistory();
      await this.loadLatestResultForSelectedMeeting();
      this.errorMessage = this.latestResult
        ? 'Minutes were generated, but the browser lost the final response. Refreshed from saved results.'
        : this.formatError(error, 'Could not generate minutes. Check the backend and local model.');
    } finally {
      this.processingMeetingId = null;
      this.refreshView();
    }
  }

  async refreshResultHistory(): Promise<void> {
    if (!this.selectedMeeting) {
      return;
    }

    await this.loadResultHistoryForMeeting(this.selectedMeeting.id);
  }

  showHistoryResult(result: AIResultResponse): void {
    this.latestResult = result;
    this.actionItems = result.actionItems ?? [];
  }

  beginEditAction(actionItem: ActionItemResponse): void {
    this.editingActionId = actionItem.id;
    this.actionEditDraft = {
      description: actionItem.description,
      proposedAssignee: actionItem.proposedAssignee ?? '',
      deadline: actionItem.deadline ?? '',
      status: actionItem.status
    };
  }

  cancelEditAction(): void {
    this.editingActionId = null;
    this.editingAttendeeId = null;
    this.actionEditDraft = createEmptyActionEditDraft();
  }

  async saveActionItem(actionItem: ActionItemResponse): Promise<void> {
    const request: UpdateActionItemRequest = {
      description: actionItem.description,
      proposedAssignee: actionItem.proposedAssignee ?? '',
      deadline: this.actionEditDraft.deadline || null,
      status: this.actionEditDraft.status
    };

    if (!request.description) {
      this.errorMessage = 'Action item description is required.';
      return;
    }

    this.savingActionId = actionItem.id;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const updated = await firstValueFrom(this.api.updateActionItem(actionItem.id, request));
      this.actionItems = this.actionItems.map((item) => item.id === updated.id ? updated : item);

      if (this.latestResult) {
        this.latestResult = {
          ...this.latestResult,
          actionItems: this.latestResult.actionItems.map((item) => item.id === updated.id ? updated : item)
        };
      }

      this.cancelEditAction();
      this.successMessage = 'Action item updated.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not update the action item.');
    } finally {
      this.savingActionId = null;
      this.refreshView();
    }
  }

  async loadActivePrompt(): Promise<void> {
    try {
      const prompt = await firstValueFrom(this.api.getActivePromptTemplate());
      this.activePrompt = prompt;
      this.promptDraft = {
        id: prompt.id,
        name: prompt.name,
        promptText: prompt.promptText,
        active: prompt.active
      };
    } catch {
      this.activePrompt = null;
    }
  }

  async savePromptTemplate(): Promise<void> {
    if (!this.promptDraft.name.trim() || !this.promptDraft.promptText.trim()) {
      this.errorMessage = 'Prompt name and content are required.';
      return;
    }

    const request: PromptTemplateRequest = {
      name: this.promptDraft.name.trim(),
      promptText: this.promptDraft.promptText.trim(),
      active: this.promptDraft.active
    };

    this.savingPrompt = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const saved = await firstValueFrom(this.api.savePromptTemplate(request, this.promptDraft.id ?? undefined));
      this.activePrompt = saved;
      this.promptDraft = {
        id: saved.id,
        name: saved.name,
        promptText: saved.promptText,
        active: saved.active
      };
      this.successMessage = 'Prompt template saved.';
    } catch (error) {
      this.errorMessage = this.formatError(error, 'Could not save the prompt template.');
    } finally {
      this.savingPrompt = false;
      this.refreshView();
    }
  }

  

  isProcessing(meeting?: MeetingResponse | null): boolean {
    const meetingId = meeting?.id ?? this.selectedMeeting?.id;
    return Boolean(meetingId && this.processingMeetingId === meetingId);
  }

  openActionCount(): number {
    return this.actionItems.filter((item) => item.status !== 'DONE').length;
  }

  completedActionCount(): number {
    return this.actionItems.filter((item) => item.status === 'DONE').length;
  }

  private async loadAttendeesForMeeting(meetingId: string): Promise<void> {
    const attendees = await this.safeLoad(firstValueFrom(this.api.getAttendees(meetingId)), []);

    if (this.selectedMeeting?.id === meetingId) {
      this.attendees = attendees;
    }
  }

  private async loadTranscriptForMeeting(meetingId: string): Promise<void> {
    const transcript = await this.safeLoad(firstValueFrom(this.api.getTranscript(meetingId)), null);

    if (this.selectedMeeting?.id === meetingId) {
      this.transcriptDraft = transcript?.content ?? '';
    }
  }

  private async loadLatestResultForMeeting(meetingId: string): Promise<void> {
    const latest = await this.safeLoad(firstValueFrom(this.api.getLatestResult(meetingId)), null);

    if (this.selectedMeeting?.id === meetingId) {
      this.latestResult = latest;
      this.actionItems = latest?.actionItems ?? this.actionItems;
    }
  }

  private async loadLatestResultForSelectedMeeting(): Promise<void> {
    if (!this.selectedMeeting) {
      return;
    }

    await this.loadLatestResultForMeeting(this.selectedMeeting.id);
  }

  private async loadResultHistoryForMeeting(meetingId: string): Promise<void> {
    const history = await this.safeLoad(firstValueFrom(this.api.getResultHistory(meetingId)), []);

    if (this.selectedMeeting?.id === meetingId) {
      this.resultHistory = history.sort((a, b) => b.versionNumber - a.versionNumber);
    }
  }

  private async loadActionItemsForMeeting(meetingId: string): Promise<void> {
    const actionItems = await this.safeLoad(firstValueFrom(this.api.getActionItems(meetingId)), []);

    if (this.selectedMeeting?.id === meetingId) {
      this.actionItems = actionItems;
    }
  }

  private async refreshSelectedMeeting(): Promise<void> {
    await this.loadMeetings();

    if (this.selectedMeeting) {
      const selected = this.meetings.find((meeting) => meeting.id === this.selectedMeeting?.id);
      if (selected) {
        this.selectedMeeting = selected;
        this.syncMeetingEditDraft(selected);
      }
    }
  }

  private clearSelectedMeeting(): void {
    this.selectedMeeting = null;
    this.latestResult = null;
    this.attendees = [];
    this.actionItems = [];
    this.resultHistory = [];
    this.transcriptDraft = '';
    this.editingActionId = null;
    this.editingAttendeeId = null;
  }

  private syncMeetingEditDraft(meeting: MeetingResponse): void {
    this.meetingEditDraft = {
      title: meeting.title,
      meetingDateTime: toDateTimeLocal(meeting.meetingDateTime),
      durationMinutes: meeting.durationMinutes,
      description: meeting.description ?? ''
    };
  }

  private async safeLoad<T>(promise: Promise<T>, fallback: T): Promise<T> {
    try {
      return await promise;
    } catch {
      return fallback;
    }
  }

  private refreshView(): void {
    this.cdr.detectChanges();
  }

  private formatError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const apiError = error.error as ErrorResponse | string | null;

      if (typeof apiError === 'string' && apiError.trim()) {
        return apiError;
      }

      if (apiError && typeof apiError !== 'string') {
        const fieldMessages = apiError.fieldErrors?.map((field) => `${field.field}: ${field.message}`).join(' ');
        return [apiError.message, fieldMessages].filter(Boolean).join(' ');
      }
    }

    return fallback;
  }
}
