import { TestBed } from '@angular/core/testing';

import { CanvasControllerService } from './canvas-controller.service';

describe('CanvasControllerService', () => {
  let service: CanvasControllerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CanvasControllerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
