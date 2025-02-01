import { Component } from '@angular/core';
import { AccessCodeDisplayComponent } from '@app/components/access-code-display/access-code-display.component';

@Component({
    selector: 'app-waiting-room-page',
    imports: [AccessCodeDisplayComponent],
    templateUrl: './waiting-room-page.component.html',
    styleUrl: './waiting-room-page.component.scss',
})
export class WaitingRoomPageComponent {}
