import { Component, OnInit } from '@angular/core';

@Component({
    selector: 'app-access-code-display',
    imports: [],
    templateUrl: './access-code-display.component.html',
    styleUrl: './access-code-display.component.scss',
})
export class AccessCodeDisplayComponent implements OnInit {
    accessCode: string | null = '121212';

    ngOnInit(): void {
        this.getAccessCode();
    }

    copyToClipboard(): void {
        if (this.accessCode) {
            navigator.clipboard.writeText(this.accessCode);
        }
    }

    private getAccessCode(): void {
        // impl this
    }
}
