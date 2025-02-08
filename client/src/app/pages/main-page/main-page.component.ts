import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { ROUTES } from '@app/constants/routes.constants';
import { ButtonClickSoundDirective } from '@app/directives/button-click-sound.directive';
import { PROJECT_METADATA } from './main-page.constants';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [CommonModule, ButtonClickSoundDirective],
})
export class MainPageComponent {
    readonly projectMetadata = PROJECT_METADATA;

    constructor(private navigation: NavigationHelper) {}

    onJoinGame(): void {
        this.navigation.navigateTo(ROUTES.joinGame);
    }

    onCreateSession(): void {
        this.navigation.navigateTo(ROUTES.createGame);
    }

    onCreateGame(): void {
        this.navigation.navigateTo(ROUTES.admin.games);
    }
}
