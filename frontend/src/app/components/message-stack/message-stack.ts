import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-message-stack',
  imports: [CommonModule],
  templateUrl: './message-stack.html'
})
export class MessageStackComponent {
  @Input() errorMessage = '';
  @Input() successMessage = '';
}

