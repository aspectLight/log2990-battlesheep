import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { AdminWaitingRoomPageComponent } from '@app/pages/admin-waiting-room/admin-waiting-room.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/character-creation-page/character-creation-page.component';
import { CreatePageComponent } from '@app/pages/create-page/create-page.component';
import { HomePageComponent } from '@app/pages/home-page/home-page.component';
import { JoinGamePageComponent } from '@app/pages/join-game-page/join-game-page.component';
import { PlayerWaitingRoomPageComponent } from '@app/pages/player-waiting-room/player-waiting-room.component';
import { UserWaitingRoomPageComponent } from '@app/pages/user-waiting-room/user-waiting-room.component';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from './app/shared/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    { path: 'home', component: HomePageComponent },
    { path: removeLeadingSlash(ROUTES.joinSession), component: JoinGamePageComponent },
    { path: 'create', component: CreatePageComponent },
    {
        path: removeLeadingSlash(ROUTES.characterCreation),
        component: CharacterCreationPageComponent,
        //canActivate: [characterCreationAccessGuard],
    },
    { path: 'admin-waiting-room/:sessionId', component: AdminWaitingRoomPageComponent },
    { path: 'player-waiting-room/:sessionId', component: PlayerWaitingRoomPageComponent },
    { path: 'user-waiting-room', component: UserWaitingRoomPageComponent },

    { path: '**', redirectTo: '/home' },
    { path: '', redirectTo: removeLeadingSlash(ROUTES.home), pathMatch: 'full' },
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
