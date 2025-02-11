import { TestBed } from '@angular/core/testing';

import { EditionViewPageService } from './edition-view-page.service';

describe('EditionViewPageService', () => {
    let service: EditionViewPageService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(EditionViewPageService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
