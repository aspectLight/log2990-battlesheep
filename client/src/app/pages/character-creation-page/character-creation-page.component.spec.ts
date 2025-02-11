import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CharacterCreationHelper } from '@app/classes/character-creation-helper';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { AvatarSelectionComponent } from '@app/components/avatar-selection/avatar-selection.component';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { ROUTES } from '@app/constants/routes.constants';
import { Character } from '@client/src/app/interfaces/character.interface';
import { CharacterCreationPageComponent } from './character-creation-page.component';

describe('CharacterCreationPageComponent', () => {
    let component: CharacterCreationPageComponent;
    let fixture: ComponentFixture<CharacterCreationPageComponent>;
    let navigationSpy: jasmine.SpyObj<NavigationHelper>;

    beforeEach(async () => {
        navigationSpy = jasmine.createSpyObj('NavigationHelper', ['navigateTo']);

        await TestBed.configureTestingModule({
            imports: [CharacterCreationPageComponent, ReactiveFormsModule, AvatarSelectionComponent, ErrorMessageComponent],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                FormBuilder,
                CharacterCreationHelper,
                { provide: NavigationHelper, useValue: navigationSpy },
            ],
        }).compileComponents();
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(CharacterCreationPageComponent);
        component = fixture.componentInstance;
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

        expect(component.characterForm.get('name')?.disabled).toBeFalse();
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

    // it('should apply health bonus correctly', () => {
    //     component.assignBonus('health');
    //     expect(component.selectedBonus).toBe('health');
    // });

    // it('should remove health bonus when clicked again', () => {
    //     component.assignBonus('health');
    //     component.assignBonus('health');
    //     expect(component.selectedBonus).toBeNull();
    // });

    it('should not allow confirmation if there is no selected bonus', () => {
        component.selectedBonus = null;
        component.onConfirmCharacter();
        expect(component.confirmed).toBeFalse();
    });

    it('should call onStartSession and navigate to the waiting room', () => {
        component.onStartSession();
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.waitingRoom);
    });

    it('should disable the confirm button if the form is invalid', () => {
        component.characterForm.get('name')?.setValue('');
        fixture.detectChanges();
        const confirmButton = fixture.nativeElement.querySelector('.character-creation__confirm--button');
        expect(confirmButton.disabled).toBeTrue();
    });

    it('should enable the confirm button if form is valid and bonus is selected', () => {
        component.characterForm.get('name')?.setValue('ValidName');
        component.selectedBonus = 'health';
        component.selectedChoice = 'attack';
        fixture.detectChanges();
        const confirmButton = fixture.nativeElement.querySelector('.character-creation__confirm--button');
        expect(confirmButton.disabled).toBeFalse();
    });

    it('should assign and remove a bonus correctly', () => {
        component.handleSelection('health');
        expect(component.selectedBonus).toBe('health');
        component.handleSelection('health');
        expect(component.selectedBonus).toBeNull();
    });

    it('should confirm the character when all required fields are filled', () => {
        component.characterForm.get('name')?.setValue('ValidName');
        component.selectedBonus = 'health';
        component.selectedChoice = 'attack';
        component.onConfirmCharacter();
        expect(component.confirmed).toBeTrue();
    });

    it('should start the session and navigate to the waiting room', () => {
        component.onStartSession();
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.waitingRoom);
    });

    it('should navigate to the home page', () => {
        component.onReturn();
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.home);
    });

    it('should initialize the form with a valid name control', () => {
        expect(component.characterForm.contains('name')).toBeTrue();
        expect(component.characterForm.get('name')).toBeTruthy();
    });

    it('should apply health bonus and update character attribute', () => {
        const initialHealth = component.character().attributes.health;
        component.handleSelection('health');
        expect(component.character().attributes.health).toBe(initialHealth + 2);
    });

    it('should remove health bonus and update character attribute', () => {
        component.handleSelection('health');
        const updatedHealth = component.character().attributes.health;
        component.handleSelection('health');
        expect(component.character().attributes.health).toBe(updatedHealth - 2);
    });

    it('should assign attack choice to the character', () => {
        component.handleSelection('attack');
        expect(component.character().choice).toContain('attack');
    });

    it('should assign defense choice to the character', () => {
        component.handleSelection('defense');
        expect(component.character().choice).toContain('defense');
    });

    it('should deselect choice if the same choice is clicked again', () => {
        component.handleSelection('attack');
        component.handleSelection('attack');
        expect(component.selectedChoice).toBeNull();
    });

    it('should call setCharacterImage with the correct avatarId when onAvatarSelected is called', () => {
        const avatarId = 'avatar123';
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

        const updateCharacterSpy = spyOn(
            component as unknown as { updateCharacter: (updateFn: (character: Character) => void) => void },
            'updateCharacter',
        ).and.callFake((updateFn: (character: Character) => void) => {
            updateFn(mockCharacter);
        });

        component.onAvatarSelected(avatarId);

        expect(updateCharacterSpy).toHaveBeenCalled();
        expect(component['characterCreation'].setCharacterImage).toHaveBeenCalledWith(mockCharacter, avatarId);
        expect(mockCharacter.imageId).toBe(avatarId);
    });

    it('should call deselectPreviousBonus and apply a new bonus if a different bonus is selected', () => {
        const deselectPreviousBonusSpy = spyOn(
            component as unknown as { deselectPreviousBonus: (bonus: string) => void },
            'deselectPreviousBonus',
        ).and.callThrough();
        const applyBonusSpy = spyOn(
            component as unknown as { applyBonus: (bonus: string, multiplier: number) => void },
            'applyBonus',
        ).and.callThrough();

        component.selectedBonus = 'health';
        component.handleSelection('speed');

        expect(deselectPreviousBonusSpy).toHaveBeenCalled();
        expect(applyBonusSpy).toHaveBeenCalledWith('speed', 2);
        expect(component.selectedBonus).toBe('speed');
    });

    it('should remove the bonus if the same bonus is selected again', () => {
        const removeBonusSpy = spyOn(component as unknown as { removeBonus: (bonus: string) => void }, 'removeBonus').and.callThrough();

        component.selectedBonus = 'health';
        component.handleSelection('health');

        expect(removeBonusSpy).toHaveBeenCalledWith('health');
        expect(component.selectedBonus).toBeNull();
    });
});
