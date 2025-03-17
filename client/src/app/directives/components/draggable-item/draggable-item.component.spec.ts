import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContainerItem } from '@app/interfaces/game.interface';
import { ItemType } from '@common/enums/item.enum';
import { DraggableItemComponent } from './draggable-item.component';

// Créer un composant hôte pour tester le composant avec les inputs requis
@Component({
    template: '<app-draggable-item [item]="item"></app-draggable-item>',
    imports: [DraggableItemComponent],
    standalone: true,
})
class TestHostComponent {
    item: ContainerItem = {
        stock: 5,
        type: ItemType.Potion,
    };
}

describe('DraggableItemComponent', () => {
    let component: DraggableItemComponent;
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        component = fixture.debugElement.children[0].componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
