import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-error-message',
    template: `
        <div class="error-message-container">
            @if(message){
            <span class="error-message__icon">⚠️</span>
            <span class="error-message__text">{{ message }}</span>
            }
        </div>
    `,
    styleUrls: ['./error-message.component.scss'],
})
export class ErrorMessageComponent {
    @Input() message: string | null = null;
}
