import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { AppComponent } from '@app/pages/app/app.component';
import { JoinGamePageComponent } from '@app/pages/join-game-page/join-game-page.component';
import { WaitingRoomTestComponent } from '@app/pages/waiting-room-test/waiting-room-test.component';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from './app/shared/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    // { path: '', redirectTo: '/home', pathMatch: 'full' },
    // { path: removeLeadingSlash(ROUTES.joinSession), component: JoinGamePageComponent },
    // {
    //     path: removeLeadingSlash(ROUTES.characterCreation),
    //     component: CharacterCreationPageComponent,
    //     //canActivate: [characterCreationAccessGuard],
    // },
    // { path: 'player-waiting-room/:sessionId', component: PlayerWaitingRoomPageComponent },

    // { path: '**', redirectTo: '/home' },
    // { path: '', redirectTo: removeLeadingSlash(ROUTES.home), pathMatch: 'full' },
    { path: '', redirectTo: 'waiting-room-test', pathMatch: 'full' },
    { path: removeLeadingSlash(ROUTES.waitingRoom), component: JoinGamePageComponent },
    {
        path: 'waiting-room-test',
        component: WaitingRoomTestComponent,
    },
    // {
    //     path: removeLeadingSlash(ROUTES.game),
    //     component: GameCanvasComponent,
    // },
    // {
    //     path: removeLeadingSlash(ROUTES.home),
    //     component: MainPageComponent,
    // },
    // {
    //     path: removeLeadingSlash(ROUTES.admin.games),
    //     component: AdminGamesPageComponent,
    // },
    // {
    //     path: removeLeadingSlash(ROUTES.games),
    //     component: UserGameListComponent,
    // },
    // {
    //     path: removeLeadingSlash(ROUTES.admin.setupGame),
    //     component: GameEditionSetupPageComponent,
    // },
    // {
    //     path: removeLeadingSlash(ROUTES.admin.createGame),
    //     component: GameEditionPageComponent,
    //     canActivate: [gameEditionAccessGuard],
    // },
    // {
    //     path: removeLeadingSlash(ROUTES.admin.editGame),
    //     component: GameEditionPageComponent,
    // },

    // {
    //     path: removeLeadingSlash(ROUTES.waitingRoom),
    //     component: WaitingRoomComponent,
    //     canActivate: [waitingRoomAccessGuard],
    // },
    { path: '**', redirectTo: removeLeadingSlash(ROUTES.home) },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
