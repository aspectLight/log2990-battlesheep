import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ATTRIBUTE_DETAILS } from '@app/constants/attribute-maps.constant';
import { CharacterAttributeComponent } from './character-attribute.component';

describe('CharacterAttributeComponent', () => {
    let component: CharacterAttributeComponent;
    let fixture: ComponentFixture<CharacterAttributeComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CommonModule, CharacterAttributeComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(CharacterAttributeComponent);
        component = fixture.componentInstance;
    });

    it('should display the health attribute details correctly', () => {
        component.attributeDetails = ATTRIBUTE_DETAILS.health;
        component.value = 100;
        fixture.detectChanges();

        const icon = fixture.debugElement.query(By.css('.character-attribute__icon img'));
        const description = fixture.debugElement.query(By.css('.character-attribute__description div'));
        const value = fixture.debugElement.query(By.css('.character-attribute__value--text'));

        expect(icon.nativeElement.src).toContain('health--icon.png');
        expect(icon.nativeElement.alt).toBe('health icon');
        expect(icon.nativeElement.title).toBe('health');
        expect(description.nativeElement.textContent).toBe(ATTRIBUTE_DETAILS.health.description);
        expect(value.nativeElement.textContent).toBe('100');
    });

    it('should display the attack attribute with dice--6 modifier when isSelected is false', () => {
        component.attributeDetails = ATTRIBUTE_DETAILS.attack;
        component.isSelected = false;
        fixture.detectChanges();

        const dice = fixture.debugElement.query(By.css('.character-attribute__modifier .dice--6'));
        expect(dice).toBeTruthy();
    });

    it('should display the attack attribute with dice--4 modifier when isSelected is true', () => {
        component.attributeDetails = ATTRIBUTE_DETAILS.attack;
        component.isSelected = true;
        fixture.detectChanges();

        const dice = fixture.debugElement.query(By.css('.character-attribute__modifier .dice--4'));
        expect(dice).toBeTruthy();
    });

    it('should not display a modifier if isChoice is not defined or false', () => {
        component.attributeDetails = ATTRIBUTE_DETAILS.speed;
        fixture.detectChanges();

        const modifier = fixture.debugElement.query(By.css('.character-attribute__modifier'));
        expect(modifier).toBeNull();
    });

    it('should display the correct icon and description for defense attribute', () => {
        component.attributeDetails = ATTRIBUTE_DETAILS.defense;
        component.value = 50;
        fixture.detectChanges();

        const icon = fixture.debugElement.query(By.css('.character-attribute__icon img'));
        const description = fixture.debugElement.query(By.css('.character-attribute__description div'));

        expect(icon.nativeElement.src).toContain('defense--icon.png');
        expect(icon.nativeElement.alt).toBe('defense icon');
        expect(icon.nativeElement.title).toBe('defense');
        expect(description.nativeElement.textContent).toBe(ATTRIBUTE_DETAILS.defense.description);
    });
});
