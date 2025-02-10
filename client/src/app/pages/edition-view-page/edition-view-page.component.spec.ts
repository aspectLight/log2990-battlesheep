import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditionViewPageComponent } from './edition-view-page.component';

describe('EditionViewPageComponent', () => {
  let component: EditionViewPageComponent;
  let fixture: ComponentFixture<EditionViewPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditionViewPageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EditionViewPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
