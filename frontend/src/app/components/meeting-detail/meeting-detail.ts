import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttendeeResponse, CreateAttendeeRequest, MeetingResponse, UpdateAttendeeRequest } from '../../models/autominutes.models';
import { AttendeeEditDraft, MeetingEditDraft } from '../../models/app-drafts';
import { initials, statusClass } from '../../utils/meeting-ui';

@Component({
  selector: 'app-meeting-detail',
  imports: [CommonModule, FormsModule],
  templateUrl: './meeting-detail.html'
})
export class MeetingDetailComponent {
  @Input({ required: true }) selectedMeeting!: MeetingResponse;
  @Input({ required: true }) meetingEditDraft!: MeetingEditDraft;
  @Input({ required: true }) attendees: AttendeeResponse[] = [];
  @Input({ required: true }) attendeeDraft!: CreateAttendeeRequest;
  @Input({ required: true }) attendeeEditDraft!: AttendeeEditDraft;
  @Input({ required: true }) transcriptDraft = '';
  @Input({ required: true }) loadingDetail = false;
  @Input({ required: true }) savingMeeting = false;
  @Input({ required: true }) savingTranscript = false;
  @Input() editingAttendeeId: string | null = null;
  @Input() savingAttendeeId: string | null = null;
  @Input({ required: true }) processingMeetingId: string | null = null;
  @Input({ required: true }) canRegenerate = false;

  @Output() saveMeeting = new EventEmitter<void>();
  @Output() deleteMeeting = new EventEmitter<void>();
  @Output() removeAttendee = new EventEmitter<AttendeeResponse>();
  @Output() attendeeEditStarted = new EventEmitter<AttendeeResponse>();
  @Output() attendeeEditCanceled = new EventEmitter<void>();
  @Output() attendeeSaved = new EventEmitter<{ attendee: AttendeeResponse; request: UpdateAttendeeRequest }>();
  @Output() addAttendee = new EventEmitter<void>();
  @Output() useSampleTranscript = new EventEmitter<void>();
  @Output() transcriptDraftChange = new EventEmitter<string>();
  @Output() saveTranscript = new EventEmitter<void>();
  @Output() processMeeting = new EventEmitter<boolean>();

  initials = initials;
  statusClass = statusClass;

  saveAttendee(attendee: AttendeeResponse): void {
    this.attendeeSaved.emit({
      attendee,
      request: {
        name: this.attendeeEditDraft.name,
        email: this.attendeeEditDraft.email,
        role: this.attendeeEditDraft.role
      }
    });
  }

  isProcessing(): boolean {
    return this.processingMeetingId === this.selectedMeeting.id;
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }
}

