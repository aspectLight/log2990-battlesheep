import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { GameInfoPanelComponent } from '@app/components/game-info-panel/game-info-panel.component';
import { AdminGamesPageComponent } from '@app/pages/admin-games-page/admin-games-page.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/character-creation-page/character-creation-page.component';
import { GameEditionPageComponent } from '@app/pages/game-edition-page/game-edition-page.component';
import { GameEditionSetupPageComponent } from '@app/pages/game-edition-setup-page/game-edition-setup-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { UserGameListComponent } from '@app/pages/user-game-list/user-game-list.component';
import { WaitingRoomComponent } from '@app/pages/waiting-room/waiting-room.component';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { characterCreationAccessGuard } from './app/guards/character-creation-access.guard';
import { gameEditionAccessGuard } from './app/guards/game-edition-access.guard';
import { waitingRoomAccessGuard } from './app/guards/waiting-room-access.guard';
import { removeLeadingSlash } from './app/shared/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: removeLeadingSlash(ROUTES.game), pathMatch: 'full' },
    {
        path: removeLeadingSlash(ROUTES.game),
        component: GameInfoPanelComponent,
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
    {
        path: removeLeadingSlash(ROUTES.characterCreation),
        component: CharacterCreationPageComponent,
        canActivate: [characterCreationAccessGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.waitingRoom),
        component: WaitingRoomComponent,
        canActivate: [waitingRoomAccessGuard],
    },
    { path: '**', redirectTo: removeLeadingSlash(ROUTES.home) },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
