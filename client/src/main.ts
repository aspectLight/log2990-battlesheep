import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { WaitingRoomPageComponent } from '@app/components/waiting-room-page/waiting-room-page.component';
import { gameEditionAccessGuard } from '@app/guards/game-edition-access.guard';
import { AdminGamesPageComponent } from '@app/pages/admin-games-page/admin-games-page.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/character-creation-page/character-creation-page.component';
import { GameEditionPageComponent } from '@app/pages/game-edition-page/game-edition-page.component';
import { GameEditionSetupPageComponent } from '@app/pages/game-edition-setup-page/game-edition-setup-page.component';
import { JoinGamePageComponent } from '@app/pages/join-game-page/join-game-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { UserGameListComponent } from '@app/pages/user-game-list/user-game-list.component';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from './app/shared/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: removeLeadingSlash(ROUTES.home), pathMatch: 'full' },
    {
        path: removeLeadingSlash(ROUTES.joinSession),
        component: JoinGamePageComponent,
    },

    {
        path: removeLeadingSlash(ROUTES.waitingRoom),
        component: WaitingRoomPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.characterCreation),
        component: CharacterCreationPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.home),
        component: MainPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.games),
        component: AdminGamesPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.games),
        component: UserGameListComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.setupGame),
        component: GameEditionSetupPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.createGame),
        component: GameEditionPageComponent,
        canActivate: [gameEditionAccessGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.admin.editGame),
        component: GameEditionPageComponent,
    },
    { path: '**', redirectTo: removeLeadingSlash(ROUTES.home) },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
