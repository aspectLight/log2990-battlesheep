import { Component, OnInit } from '@angular/core';
import { ButtonClickSoundDirective } from '@app/directives/button-click-sound.directive';
import { SessionStateService } from '@app/services/session-state.service';

@Component({
    selector: 'app-access-code-display',
    templateUrl: './access-code-display.component.html',
    styleUrl: './access-code-display.component.scss',
    imports: [ButtonClickSoundDirective],
})
export class AccessCodeDisplayComponent implements OnInit {
    accessCode: string | null = null;

    constructor(private sessionStateService: SessionStateService) {}

    ngOnInit(): void {
        this.sessionStateService.fetchAndSaveSessionToken().subscribe({
            next: (token) => {
                this.accessCode = token;
                this.sessionStateService.submitSessionCreationRequest();
            },
        });
    }

    copyToClipboard(): void {
        if (this.accessCode) {
            navigator.clipboard.writeText(this.accessCode);
        }
    }
}
