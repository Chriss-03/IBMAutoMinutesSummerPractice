import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PromptTemplateDraft } from '../../models/app-drafts';

@Component({
  selector: 'app-prompt-template',
  imports: [CommonModule, FormsModule],
  templateUrl: './prompt-template.html'
})
export class PromptTemplateComponent {
  @Input({ required: true }) promptDraft!: PromptTemplateDraft;
  @Input({ required: true }) savingPrompt = false;

  @Output() savePrompt = new EventEmitter<void>();
}

