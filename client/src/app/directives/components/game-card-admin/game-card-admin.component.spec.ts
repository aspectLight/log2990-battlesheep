import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameDisplay } from '@app/interfaces/game.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { GameCardAdminComponent } from './game-card-admin.component';

// Créer un composant hôte pour tester le composant avec les inputs requis
@Component({
    template: '<app-game-card-admin [gameDisplay]="gameDisplay"></app-game-card-admin>',
    imports: [GameCardAdminComponent],
    standalone: true,
})
class TestHostComponent {
    gameDisplay: GameDisplay = {
        id: 'test-id',
        name: 'Test Game',
        mode: GameMode.Classic,
        size: GameSize.Small,
        description: 'Test description',
        mapImageUrl: 'test-url',
        lastModified: new Date(),
        visibility: true,
    };
}

describe('GameCardAdminComponent', () => {
    let component: GameCardAdminComponent;
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideHttpClientTesting()],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        component = fixture.debugElement.children[0].componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
