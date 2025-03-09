import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/common/character-creation-page/character-creation-page.component';
import { WaitingRoomPageComponent } from '@app/pages/common/waiting-room-page/waiting-room-page.component';
import { AdminGamesPageComponent } from '@app/pages/game-creation/admin-games-page/admin-games-page.component';
import { GameEditionPageComponent } from '@app/pages/game-creation/game-edition-page/game-edition-page.component';
import { GameEditionSetupPageComponent } from '@app/pages/game-creation/game-edition-setup-page/game-edition-setup-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { UserGameListComponent } from '@app/pages/session-creation/user-game-list/user-game-list.component';
import { JoinGamePageComponent } from '@app/pages/session-join/join-game-page/join-game-page.component';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from './app/shared/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: removeLeadingSlash(ROUTES.home), pathMatch: 'full' },
    // {
    //     path: removeLeadingSlash(ROUTES.game),
    //     component: GamePageComponent,
    // },
    {
        path: removeLeadingSlash(ROUTES.joinSession),
        component: JoinGamePageComponent,
        //canActivate: [joinGameRoleGuard, mainPageAccessGuard, refreshRedirectGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.waitingRoom),
        component: WaitingRoomPageComponent,
        //canActivate: [characterCreationAccessGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.characterCreation),
        component: CharacterCreationPageComponent,
        //canActivate: [characterCreationAccessGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.home),
        component: MainPageComponent,
    },
    {
        path: removeLeadingSlash(ROUTES.admin.games),
        component: AdminGamesPageComponent,
        //canActivate: [adminRoleGuard, mainPageAccessGuard, refreshRedirectGuard, adminBranchGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.games),
        component: UserGameListComponent,
        //canActivate: [creatorRoleGuard, mainPageAccessGuard, refreshRedirectGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.admin.setupGame),
        component: GameEditionSetupPageComponent,
        //canActivate: [adminBranchGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.admin.createGame),
        component: GameEditionPageComponent,
        //canActivate: [gameEditionAccessGuard, adminBranchGuard],
    },
    {
        path: removeLeadingSlash(ROUTES.admin.editGame),
        component: GameEditionPageComponent,
        //canActivate: [adminBranchGuard],
    },
    { path: '**', redirectTo: removeLeadingSlash(ROUTES.home) },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
