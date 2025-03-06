import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { GameCanvasComponent } from '@app/components/game-canvas/game-canvas.component';
import { AdminGamesPageComponent } from '@app/pages/admin-games-page/admin-games-page.component';
import { AdminWaitingRoomPageComponent } from '@app/pages/admin-waiting-room/admin-waiting-room.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/character-creation-page/character-creation-page.component';
import { CreatePageComponent } from '@app/pages/create-page/create-page.component';
import { GameEditionPageComponent } from '@app/pages/game-edition-page/game-edition-page.component';
import { GameEditionSetupPageComponent } from '@app/pages/game-edition-setup-page/game-edition-setup-page.component';
import { HomePageComponent } from '@app/pages/home-page/home-page.component';
import { JoinPageComponent } from '@app/pages/join-page/join-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { PlayerWaitingRoomPageComponent } from '@app/pages/player-waiting-room/player-waiting-room.component';
import { UserGameListComponent } from '@app/pages/user-game-list/user-game-list.component';
import { UserWaitingRoomPageComponent } from '@app/pages/user-waiting-room/user-waiting-room.component';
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
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    { path: 'home', component: HomePageComponent },
    { path: 'join', component: JoinPageComponent },
    { path: 'create', component: CreatePageComponent },
    { path: 'admin-waiting-room/:sessionId', component: AdminWaitingRoomPageComponent },
    { path: 'player-waiting-room/:sessionId', component: PlayerWaitingRoomPageComponent },
    { path: 'user-waiting-room', component: UserWaitingRoomPageComponent },

    { path: '**', redirectTo: '/home' },
    { path: '', redirectTo: removeLeadingSlash(ROUTES.game), pathMatch: 'full' },
    {
        path: removeLeadingSlash(ROUTES.game),
        component: GameCanvasComponent,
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
