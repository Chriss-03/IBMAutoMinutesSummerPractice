import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MeetingDraft } from '../../models/app-drafts';

@Component({
  selector: 'app-meeting-composer',
  imports: [CommonModule, FormsModule],
  templateUrl: './meeting-composer.html'
})
export class MeetingComposerComponent {
  @Input({ required: true }) meetingDraft!: MeetingDraft;
  @Input({ required: true }) savingMeeting = false;
  @Input({ required: true }) processing = false;

  @Output() useSampleTranscript = new EventEmitter<void>();
  @Output() addDraftAttendee = new EventEmitter<void>();
  @Output() removeDraftAttendee = new EventEmitter<number>();
  @Output() createMeeting = new EventEmitter<boolean>();

  trackByIndex(index: number): number {
    return index;
  }
}

