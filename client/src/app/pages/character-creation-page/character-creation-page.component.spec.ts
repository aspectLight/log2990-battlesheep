import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CharacterCreationHelper } from '@app/classes/character-creation-helper';
import { AvatarSelectionComponent } from '@app/components/avatar-selection/avatar-selection.component';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { ROUTES } from '@app/constants/routes.constants';
import { Character } from '@app/interfaces/character';
import { addLeadingSlash } from '../../util/route.util';
import { CharacterCreationPageComponent } from './character-creation-page.component';

describe('CharacterCreationPageComponent', () => {
    let component: CharacterCreationPageComponent;
    let fixture: ComponentFixture<CharacterCreationPageComponent>;
    let router: Router;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CharacterCreationPageComponent, ReactiveFormsModule, AvatarSelectionComponent, ErrorMessageComponent],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                FormBuilder,
                CharacterCreationHelper,
                { provide: Router, useValue: { navigate: jasmine.createSpy() } },
            ],
        }).compileComponents();
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(CharacterCreationPageComponent);
        component = fixture.componentInstance;
        router = TestBed.inject(Router);
        fixture.detectChanges();
    });

    afterEach(() => {
        component.confirmed = false;
        component.selectedBonus = null;
        component.selectedChoice = null;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should disable name input when character is confirmed', () => {
        component.selectedBonus = 'health';
        component.characterForm.patchValue({ name: 'ValidName' });

        component.onConfirmCharacter();

        expect(component.characterForm.get('name')?.disabled).toBeTrue();
    });

    it('should enable name input when character is not confirmed', () => {
        component.confirmed = false;
        component.characterForm.get('name')?.enable();
        expect(component.characterForm.get('name')?.enabled).toBeTrue();
    });

    it('should call onAvatarSelected method when avatar is selected', () => {
        const avatarId = 'avatar123';
        spyOn(component, 'onAvatarSelected');
        component.onAvatarSelected(avatarId);
        expect(component.onAvatarSelected).toHaveBeenCalledWith(avatarId);
    });

    it('should apply health bonus correctly', () => {
        component.assignBonus('health');
        expect(component.selectedBonus).toBe('health');
    });

    it('should remove health bonus when clicked again', () => {
        component.assignBonus('health');
        component.assignBonus('health');
        expect(component.selectedBonus).toBeNull();
    });

    it('should not allow confirmation if there is no selected bonus', () => {
        component.selectedBonus = null;
        component.onConfirmCharacter();
        expect(component.confirmed).toBeFalse();
    });

    it('should call onStartSession and navigate to the waiting room', () => {
        component.onStartSession();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.waitingRoom)]);
    });

    it('should disable the confirm button if the form is invalid', () => {
        component.characterForm.get('name')?.setValue('');
        fixture.detectChanges();
        const confirmButton = fixture.nativeElement.querySelector('.confirm-button');
        expect(confirmButton.disabled).toBeTrue();
    });

    it('should enable the confirm button if form is valid and bonus is selected', () => {
        component.characterForm.get('name')?.setValue('ValidName');
        component.selectedBonus = 'health';
        component.selectedChoice = 'attack';
        fixture.detectChanges();
        const confirmButton = fixture.nativeElement.querySelector('.confirm-button');
        expect(confirmButton.disabled).toBeFalse();
    });

    it('should assign and remove a bonus correctly', () => {
        component.assignBonus('health');
        expect(component.selectedBonus).toBe('health');
        component.assignBonus('health');
        expect(component.selectedBonus).toBeNull();
    });

    it('should confirm the character when all required fields are filled', () => {
        component.characterForm.get('name')?.setValue('ValidName');
        component.selectedBonus = 'health';
        component.onConfirmCharacter();
        expect(component.confirmed).toBeTrue();
    });

    it('should start the session and navigate to the waiting room', () => {
        component.onStartSession();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.waitingRoom)]);
    });

    it('should navigate to the home page', () => {
        component.onReturn();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.home)]);
    });

    it('should initialize the form with a valid name control', () => {
        expect(component.characterForm.contains('name')).toBeTrue();
        expect(component.characterForm.get('name')).toBeTruthy();
    });

    it('should apply health bonus and update character attribute', () => {
        const initialHealth = component.character().attributes.health;
        component.assignBonus('health');
        expect(component.character().attributes.health).toBe(initialHealth + 2);
    });

    it('should remove health bonus and update character attribute', () => {
        component.assignBonus('health');
        const updatedHealth = component.character().attributes.health;
        component.assignBonus('health');
        expect(component.character().attributes.health).toBe(updatedHealth - 2);
    });

    it('should assign attack choice to the character', () => {
        component.assignChoice('attack');
        expect(component.character().choice).toContain('attack');
    });

    it('should assign defense choice to the character', () => {
        component.assignChoice('defense');
        expect(component.character().choice).toContain('defense');
    });

    it('should deselect choice if the same choice is clicked again', () => {
        component.assignChoice('attack');
        component.assignChoice('attack');
        expect(component.selectedChoice).toBeNull();
    });

    it('should call setCharacterImage with the correct avatarId when onAvatarSelected is called', () => {
        const avatarId: string = 'avatar123';
        const mockCharacter: Character = {
            id: 'char1',
            name: 'Test Character',
            attributes: {
                health: 10,
                speed: 5,
                attack: 8,
                defense: 6,
            },
            imageId: avatarId,
            choice: 'attack',
        };

        spyOn(component['characterCreation'], 'setCharacterImage').and.callThrough();
        spyOn(component as any, 'updateCharacter').and.callFake((updateFn: (character: Character) => void) => {
            updateFn(mockCharacter);
        });

        component.onAvatarSelected(avatarId);

        expect(component['updateCharacter']).toHaveBeenCalled();
        expect(component['characterCreation'].setCharacterImage).toHaveBeenCalledWith(mockCharacter, avatarId);
        expect(mockCharacter.imageId).toBe(avatarId);
    });

    it('should call deselectPreviousBonus and apply a new bonus if a different bonus is selected', () => {
        const deselectPreviousBonusSpy = spyOn<any>(component, 'deselectPreviousBonus').and.callThrough();
        const applyBonusSpy = spyOn<any>(component, 'applyBonus').and.callThrough();

        component.selectedBonus = 'health';
        component.assignBonus('speed');

        expect(deselectPreviousBonusSpy).toHaveBeenCalled();
        expect(applyBonusSpy).toHaveBeenCalledWith('speed', 2);
        expect(component.selectedBonus).toBe('speed');
    });

    it('should remove the bonus if the same bonus is selected again', () => {
        const removeBonusSpy = spyOn<any>(component, 'removeBonus').and.callThrough();

        component.selectedBonus = 'health';
        component.assignBonus('health');

        expect(removeBonusSpy).toHaveBeenCalledWith('health');
        expect(component.selectedBonus).toBeNull();
    });
});
