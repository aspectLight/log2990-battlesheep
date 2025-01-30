import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-error-message',
    template: `
        @if(message){
        <span class="error-message__icon">⚠️</span>
        <span class="error-message__text">{{ message }}</span>
        }
    `,
    styleUrls: ['./error-message.component.scss'],
})
export class ErrorMessageComponent {
    @Input() message: string | null = null;
}
