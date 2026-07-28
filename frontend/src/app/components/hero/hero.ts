import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-hero',
  imports: [CommonModule],
  templateUrl: './hero.html'
})
export class HeroComponent {
  @Input({ required: true }) meetingsCount = 0;
  @Input({ required: true }) openActionCount = 0;
  @Input({ required: true }) completedActionCount = 0;
  @Input({ required: true }) loadingMeetings = false;
  @Input({ required: true }) savingMeeting = false;
  @Input({ required: true }) processing = false;
  @Input({ required: true }) hasError = false;

  @Output() refreshMeetings = new EventEmitter<void>();
  @Output() createMeeting = new EventEmitter<boolean>();
}

