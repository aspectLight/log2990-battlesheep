import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { INPUT_ERROR_MESSAGES } from '@app/constants/error-messages.constant';

@Component({
    selector: 'app-name-input',
    imports: [ErrorMessageComponent, ReactiveFormsModule],
    templateUrl: './name-input.component.html',
    styleUrl: './name-input.component.scss',
})
export class NameInputComponent {
    @Input() form: FormGroup;
    @Input() confirmed: boolean;
    @Input() isDescription: boolean = false;

    errorMessages = INPUT_ERROR_MESSAGES;

    get name() {
        return this.form.get('name');
    }
}
