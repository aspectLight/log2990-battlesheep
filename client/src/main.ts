import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { AdminGamesPageComponent } from '@app/pages/admin-games-page/admin-games-page.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/character-creation-page/character-creation-page.component';
import { GameEditionPageComponent } from '@app/pages/game-edition-page/game-edition-page.component';
import { GameEditionSetupPageComponent } from '@app/pages/game-edition-setup-page/game-edition-setup-page.component';
import { GamePageComponent } from '@app/pages/game-page/game-page.component';
import { JoinSessionPageComponent } from '@app/pages/join-session-page/join-session-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { UserGameListPageComponent } from '@app/pages/user-game-list-page/user-game-list.component';
import { WaitingRoomPageComponent } from '@app/pages/waiting-room-page/waiting-room-page.component';
import { CombatNotificationService } from '@app/services/combat-notification/combat-notification.service';
import { removeLeadingSlash } from './app/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: removeLeadingSlash(ROUTES.home), pathMatch: 'full' },

    {
        path: removeLeadingSlash(ROUTES.home),
        component: MainPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.games),
        component: AdminGamesPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.setupGame),
        component: GameEditionSetupPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.createGame),
        component: GameEditionPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.editGame),
        component: GameEditionPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.games),
        component: UserGameListPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.characterCreation),
        component: CharacterCreationPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.joinSession),
        component: JoinSessionPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.waitingRoom),
        component: WaitingRoomPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.game),
        component: GamePageComponent,
    },
    { path: '**', redirectTo: removeLeadingSlash(ROUTES.home) },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations(), CombatNotificationService],
});
