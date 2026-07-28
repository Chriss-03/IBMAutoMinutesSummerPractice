import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AIResultResponse, ActionItemResponse, ActionItemStatus, MeetingResponse } from '../../models/autominutes.models';
import { ActionItemEditDraft } from '../../models/app-drafts';
import { lines, statusClass } from '../../utils/meeting-ui';

@Component({
  selector: 'app-generated-minutes',
  imports: [CommonModule, FormsModule],
  templateUrl: './generated-minutes.html'
})
export class GeneratedMinutesComponent {
  @Input({ required: true }) selectedMeeting!: MeetingResponse;
  @Input() latestResult: AIResultResponse | null = null;
  @Input({ required: true }) actionItems: ActionItemResponse[] = [];
  @Input({ required: true }) resultHistory: AIResultResponse[] = [];
  @Input({ required: true }) actionStatuses: ActionItemStatus[] = [];
  @Input() editingActionId: string | null = null;
  @Input({ required: true }) actionEditDraft!: ActionItemEditDraft;
  @Input() savingActionId: string | null = null;
  @Input() processingMeetingId: string | null = null;

  @Output() historyResultSelected = new EventEmitter<AIResultResponse>();
  @Output() actionEditStarted = new EventEmitter<ActionItemResponse>();
  @Output() actionEditCanceled = new EventEmitter<void>();
  @Output() actionItemSaved = new EventEmitter<ActionItemResponse>();

  lines = lines;
  statusClass = statusClass;

  shareMessage = '';

  downloadMinutes(): void {
    if (!this.latestResult) {
      return;
    }

    this.downloadMarkdown(this.exportFileName(), this.buildExportContent());
    this.showShareMessage('Minutes downloaded.');
  }

  async shareMinutes(): Promise<void> {
    if (!this.latestResult) {
      return;
    }

    const content = this.buildExportContent();
    const fileName = this.exportFileName();
    const file = new File([content], fileName, { type: 'text/markdown' });
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `${this.selectedMeeting.title} minutes`,
          text: this.latestResult.summary || 'AutoMinutes meeting minutes',
          files: [file]
        });
        this.showShareMessage('Share dialog opened.');
        return;
      }

      if (navigator.share) {
        await navigator.share({
          title: `${this.selectedMeeting.title} minutes`,
          text: content
        });
        this.showShareMessage('Share dialog opened.');
        return;
      }

      await this.copyMinutes();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        this.showShareMessage('Share cancelled.');
        return;
      }

      await this.copyMinutes();
    }
  }

  async copyMinutes(): Promise<void> {
    if (!this.latestResult) {
      return;
    }

    try {
      await navigator.clipboard.writeText(this.buildExportContent());
      this.showShareMessage('Minutes copied to clipboard.');
    } catch {
      this.downloadMarkdown(this.exportFileName(), this.buildExportContent());
      this.showShareMessage('Clipboard unavailable, downloaded instead.');
    }
  }

  private exportFileName(): string {
    return `${this.slugify(this.selectedMeeting.title)}-minutes-v${this.latestResult?.versionNumber ?? 1}.md`;
  }

  private downloadMarkdown(fileName: string, content: string): void {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private showShareMessage(message: string): void {
    this.shareMessage = message;
    window.setTimeout(() => {
      if (this.shareMessage === message) {
        this.shareMessage = '';
      }
    }, 3500);
  }

  private buildExportContent(): string {
    const result = this.latestResult;

    if (!result) {
      return '';
    }

    const sections = [
      `# ${this.selectedMeeting.title}`,
      `Date: ${this.selectedMeeting.meetingDateTime}`,
      `Duration: ${this.selectedMeeting.durationMinutes} minutes`,
      `Version: v${result.versionNumber}`,
      '',
      '## Summary',
      result.summary || 'Summary unavailable',
      '',
      this.formatSection('Details', result.detailedSummary),
      this.formatSection('Discussion Points', result.keyDiscussionPoints),
      this.formatSection('Decisions', result.decisions),
      this.formatSection('Follow-up Notes', result.followUpNotes),
      '## Action Items',
      ...this.formatActionItems()
    ];

    return sections.filter((section) => section !== '').join('\n');
  }

  private formatSection(title: string, value: string | null | undefined): string {
    const items = this.lines(value);

    if (items.length === 0) {
      return '';
    }

    return [`## ${title}`, ...items.map((item) => `- ${item}`), ''].join('\n');
  }

  private formatActionItems(): string[] {
    if (this.actionItems.length === 0) {
      return ['No action items.', ''];
    }

    return [
      ...this.actionItems.map((item) => {
        const assignee = item.proposedAssignee ? ` - ${item.proposedAssignee}` : '';
        const deadline = item.deadline ? ` - due ${item.deadline}` : '';
        return `- [${item.status}] ${item.description}${assignee}${deadline}`;
      }),
      ''
    ];
  }

  private slugify(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'meeting';
  }

  isProcessing(): boolean {
    return this.processingMeetingId === this.selectedMeeting.id;
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }
}
