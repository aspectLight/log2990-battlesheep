import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ATTRIBUTE_DETAILS } from '@app/constants/attribute-maps.constant';
import { Attribute } from '@app/interfaces/character';
import { TwoOptionSelectionComponent } from './two-option-selection.component';

describe('TwoOptionSelectionComponent', () => {
    let component: TwoOptionSelectionComponent;
    let fixture: ComponentFixture<TwoOptionSelectionComponent>;

    const option1: Attribute = 'health';
    const option2: Attribute = 'speed';

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TwoOptionSelectionComponent],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(TwoOptionSelectionComponent);
        component = fixture.componentInstance;
        component.option1 = option1;
        component.option2 = option2;
        fixture.detectChanges();
    });

    it('should display two buttons for the options', () => {
        const buttons = fixture.debugElement.queryAll(By.css('button'));
        expect(buttons.length).toBe(2);
    });

    it('should set the aria-pressed attribute correctly for the selected option', () => {
        component.selectedOption = option1;
        fixture.detectChanges();

        const button1 = fixture.debugElement.query(By.css('.two-option-selection__button--option1'));
        const button2 = fixture.debugElement.query(By.css('.two-option-selection__button--option2'));

        expect(button1.nativeElement.getAttribute('aria-pressed')).toBe('true');
        expect(button2.nativeElement.getAttribute('aria-pressed')).toBe('false');
    });

    it('should emit the selected option when clicked', () => {
        spyOn(component.activeOption, 'emit');

        const button1 = fixture.debugElement.query(By.css('.two-option-selection__button--option1'));
        button1.nativeElement.click();

        expect(component.activeOption.emit).toHaveBeenCalledWith(option1);
    });

    it('should not emit the selected option if disabled', () => {
        spyOn(component.activeOption, 'emit');
        component.isDisabled = true;
        fixture.detectChanges();

        const button1 = fixture.debugElement.query(By.css('.two-option-selection__button--option1'));
        button1.nativeElement.click();

        expect(component.activeOption.emit).not.toHaveBeenCalled();
    });

    it('should show the correct tooltip text for option1', () => {
        const button1 = fixture.debugElement.query(By.css('.two-option-selection__button--option1'));
        const tooltipText = button1.nativeElement.getAttribute('title');
        expect(tooltipText).toBe(ATTRIBUTE_DETAILS[option1].description);
    });

    it('should show the correct tooltip text for option2', () => {
        const button2 = fixture.debugElement.query(By.css('.two-option-selection__button--option2'));
        const tooltipText = button2.nativeElement.getAttribute('title');
        expect(tooltipText).toBe(ATTRIBUTE_DETAILS[option2].description);
    });

    it('should display the correct icon for option1', () => {
        const button1 = fixture.debugElement.query(By.css('.two-option-selection__button--option1 img'));
        const iconPath = button1.nativeElement.src;
        expect(iconPath).toContain(ATTRIBUTE_DETAILS[option1].iconUrl);
    });

    it('should display the correct icon for option2', () => {
        const button2 = fixture.debugElement.query(By.css('.two-option-selection__button--option2 img'));
        const iconPath = button2.nativeElement.src;
        expect(iconPath).toContain(ATTRIBUTE_DETAILS[option2].iconUrl);
    });

    it('should set the selected class on the selected option', () => {
        component.selectedOption = option2;
        fixture.detectChanges();

        const button1 = fixture.debugElement.query(By.css('.two-option-selection__button--option1'));
        const button2 = fixture.debugElement.query(By.css('.two-option-selection__button--option2'));

        expect(button1.nativeElement.classList).not.toContain('selected');
        expect(button2.nativeElement.classList).toContain('selected');
    });
});
