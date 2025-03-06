import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CharacterMetadataInputComponent } from './character-metadata-input.component';

describe('CharacterMetadataInputComponent', () => {
    let component: CharacterMetadataInputComponent;
    let fixture: ComponentFixture<CharacterMetadataInputComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CharacterMetadataInputComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(CharacterMetadataInputComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
