import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

const MAX = 4;

@Component({
    selector: 'app-join-page',
    imports: [FormsModule, CommonModule],
    templateUrl: './join-page.component.html',
    styleUrl: './join-page.component.scss',
})
export class JoinPageComponent {
    accessCode: string = '';
    errorMessage: string = '';

    validateInput(event: KeyboardEvent) {
        const inputChar = event.key;
        if (!/^\d$/.test(inputChar)) {
            event.preventDefault();
        }
    }

    checkLength() {
        if (this.accessCode.length !== MAX) {
            this.errorMessage = 'The code must be exactly 4 digits.';
        } else {
            this.errorMessage = '';
        }
    }
}
