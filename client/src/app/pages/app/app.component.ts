import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificationDialogComponent } from '@app/directives/components/notification-dialog/notification-dialog.component';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    imports: [RouterOutlet, NotificationDialogComponent],
})
export class AppComponent {}
