import { Component, input } from '@angular/core';

@Component({
    selector: 'app-error-message',
    template: `
        <div class="error-message-container">
            @if (message()) {
            <span class="error-message__icon" aria-hidden="true">⚠️</span>
            <span class="error-message__text">{{ message() }}</span>
            }
        </div>
    `,
})
export class ErrorMessageComponent {
    message = input<string>();
}
