import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MeetingResponse, ProcessingStatus } from '../../models/autominutes.models';
import { statusClass, timeValue } from '../../utils/meeting-ui';

type MeetingSortMode = 'newest' | 'oldest' | 'title';
type MeetingStatusFilter = 'ALL' | ProcessingStatus;

@Component({
  selector: 'app-meeting-list',
  imports: [CommonModule, FormsModule],
  templateUrl: './meeting-list.html'
})
export class MeetingListComponent {
  @Input({ required: true }) meetings: MeetingResponse[] = [];
  @Input() selectedMeeting: MeetingResponse | null = null;
  @Input({ required: true }) loadingMeetings = false;
  @Input() processingMeetingId: string | null = null;

  @Output() meetingSelected = new EventEmitter<MeetingResponse>();

  readonly statusFilters: MeetingStatusFilter[] = ['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];
  readonly sortModes: { value: MeetingSortMode; label: string }[] = [
    { value: 'newest', label: 'Newest' },
    { value: 'oldest', label: 'Oldest' },
    { value: 'title', label: 'Title' }
  ];

  searchTerm = '';
  statusFilter: MeetingStatusFilter = 'ALL';
  sortMode: MeetingSortMode = 'newest';

  statusClass = statusClass;

  filteredMeetings(): MeetingResponse[] {
    const query = this.searchTerm.trim().toLowerCase();

    return this.meetings
      .filter((meeting) => this.statusFilter === 'ALL' || meeting.processingStatus === this.statusFilter)
      .filter((meeting) => {
        if (!query) {
          return true;
        }

        return [meeting.title, meeting.description ?? '', meeting.processingStatus]
          .some((value) => value.toLowerCase().includes(query));
      })
      .sort((a, b) => {
        if (this.sortMode === 'title') {
          return a.title.localeCompare(b.title);
        }

        const direction = this.sortMode === 'newest' ? -1 : 1;
        return direction * (timeValue(a.createdAt) - timeValue(b.createdAt));
      });
  }

  isProcessing(meeting: MeetingResponse): boolean {
    return this.processingMeetingId === meeting.id;
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }
}
