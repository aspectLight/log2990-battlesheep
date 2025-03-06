import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { AdminWaitingRoomPageComponent } from '@app/pages/admin-waiting-room/admin-waiting-room.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CreatePageComponent } from '@app/pages/create-page/create-page.component';
import { HomePageComponent } from '@app/pages/home-page/home-page.component';
import { JoinPageComponent } from '@app/pages/join-page/join-page.component';
import { PlayerWaitingRoomPageComponent } from '@app/pages/player-waiting-room/player-waiting-room.component';
import { UserWaitingRoomPageComponent } from '@app/pages/user-waiting-room/user-waiting-room.component';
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
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
