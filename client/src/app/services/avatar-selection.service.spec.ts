import { TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CharacterAvatarDto } from '@common/dto/character-avatar.dto';
import { AvatarSelectionService } from './avatar-selection.service';

describe('AvatarSelectionService', () => {
    let service: AvatarSelectionService;
    let httpTestingController: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(AvatarSelectionService);
        httpTestingController = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpTestingController.verify();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should fetch available avatars', () => {
        const mockAvatars: CharacterAvatarDto[] = [
            { id: '1', name: 'Avatar1', imageUrl: 'url1' },
            { id: '2', name: 'Avatar2', imageUrl: 'url2' },
        ];

        service.getAvailableAvatars().subscribe((avatars) => {
            expect(avatars).toEqual(mockAvatars);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}`);
        expect(req.request.method).toEqual('GET');
        req.flush(mockAvatars);
    });
});
