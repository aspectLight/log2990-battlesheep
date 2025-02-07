import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { ERROR_MESSAGES } from '@app/constants/error-messages.constant';

@Component({
    selector: 'app-name-input',
    imports: [ErrorMessageComponent, ReactiveFormsModule],
    templateUrl: './name-input.component.html',
    styleUrl: './name-input.component.scss',
})
export class NameInputComponent {
    @Input() characterForm: FormGroup;
    @Input() errorMessages = ERROR_MESSAGES;
    @Input() confirmed: boolean;

    get name() {
        return this.characterForm.get('name');
    }
}
