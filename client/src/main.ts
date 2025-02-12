import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { AdminGamesPageComponent } from '@app/pages/admin-games-page/admin-games-page.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CharacterCreationPageComponent } from '@app/pages/character-creation-page/character-creation-page.component';
import { EditionViewPageComponent } from '@app/pages/edition-view-page/edition-view-page.component';
import { GameSetupPageComponent } from '@app/pages/game-setup-page/game-setup-page.component';
import { GamesPageComponent } from '@app/pages/games-page/games-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { WaitingRoomPageComponent } from '@app/pages/waiting-room-page/waiting-room-page.component';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: ROUTES.home, pathMatch: 'full' },
    { path: 'game-setup', component: GameSetupPageComponent },

    { path: ROUTES.home, component: MainPageComponent },
    { path: ROUTES.games, component: GamesPageComponent },
    { path: ROUTES.createCharacter, component: CharacterCreationPageComponent },
    { path: ROUTES.waitingRoom, component: WaitingRoomPageComponent },
    { path: ROUTES.admin.games, component: AdminGamesPageComponent },
    { path: ROUTES.home, component: EditionViewPageComponent },
    // { path: 'admin/edit-game/:id', component: EditionViewPageComponent },
    { path: 'admin/create-game', component: EditionViewPageComponent },
    { path: '**', redirectTo: ROUTES.home },
    { path: 'game-setup', component: GameSetupPageComponent },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
