import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { AppComponent } from '@app/pages/app/app.component';
import { GameEditionPageComponent } from '@app/pages/game-edition-page/game-edition-page.component';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from './app/shared/utils/route.utils';
import { environment } from './environments/environment';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: removeLeadingSlash(ROUTES.admin.editGame), pathMatch: 'full' },
    { path: removeLeadingSlash(ROUTES.admin.editGame), component: GameEditionPageComponent },
    //{ path: removeLeadingSlash(ROUTES.admin.setupGame), component: GameEditionSetupComponent },
    { path: '**', redirectTo: '/home' },
];

bootstrapApplication(AppComponent, {
    providers: [provideHttpClient(), provideRouter(routes, withHashLocation()), provideAnimations()],
});
