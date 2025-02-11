import { TestBed } from '@angular/core/testing';
import { GameObject, GameObjectService } from './game-object.service';

describe('GameObjectService', () => {
    let service: GameObjectService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(GameObjectService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should return game objects via getGameObjects', () => {
        // Create dummy game objects with all required properties.
        const dummyGameObjects: GameObject[] = [
            {
                id: 1,
                name: 'GameObject1',
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                image: 'img1.png',
                grayscaleImage: 'gray1.png',
            },
            {
                id: 2,
                name: 'GameObject2',
                x: 10,
                y: 10,
                width: 200,
                height: 200,
                image: 'img2.png',
                grayscaleImage: 'gray2.png',
            },
        ];

        (service as any).gameObjects = dummyGameObjects;

        expect(service.getGameObjects()).toEqual(dummyGameObjects);
    });
});
