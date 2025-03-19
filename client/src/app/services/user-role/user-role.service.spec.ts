// import { TestBed } from '@angular/core/testing';
// import { UserRole } from '@app/enums/connection.enum';
// import { UserRoleService } from './user-role.service';

// describe('UserRoleService', () => {
//     let service: UserRoleService;

//     const CREATOR_ROLE = UserRole.Creator;
//     const PARTICIPANT_ROLE = UserRole.Participant;

//     beforeEach(() => {
//         TestBed.configureTestingModule({});
//         service = TestBed.inject(UserRoleService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initialization', () => {
//         it('should initialize with Participant role by default', () => {
//             expect(service.isParticipant()).toBeTrue();
//             expect(service.isCreator()).toBeFalse();
//         });
//     });

//     describe('role setters', () => {
//         it('should set role to Creator when setCreator is called', () => {
//             service.setCreator();
//             expect(service.isCreator()).toBeTrue();
//             expect(service.isParticipant()).toBeFalse();
//         });

//         it('should set role to Participant when setParticipant is called', () => {
//             service.setCreator();
//             expect(service.isCreator()).toBeTrue();

//             service.setParticipant();
//             expect(service.isParticipant()).toBeTrue();
//             expect(service.isCreator()).toBeFalse();
//         });
//     });

//     describe('role checkers', () => {
//         it('should return true from isCreator when role is Creator', () => {
//             service.setCreator();
//             expect(service.isCreator()).toBeTrue();
//         });

//         it('should return false from isCreator when role is Participant', () => {
//             service.setParticipant();
//             expect(service.isCreator()).toBeFalse();
//         });

//         it('should return true from isParticipant when role is Participant', () => {
//             service.setParticipant();
//             expect(service.isParticipant()).toBeTrue();
//         });

//         it('should return false from isParticipant when role is Creator', () => {
//             service.setCreator();
//             expect(service.isParticipant()).toBeFalse();
//         });

//         it('should return true from hasRole when provided matching role', () => {
//             service.setCreator();
//             expect(service.hasRole(CREATOR_ROLE)).toBeTrue();
//             expect(service.hasRole(PARTICIPANT_ROLE)).toBeFalse();

//             service.setParticipant();
//             expect(service.hasRole(PARTICIPANT_ROLE)).toBeTrue();
//             expect(service.hasRole(CREATOR_ROLE)).toBeFalse();
//         });
//     });

//     describe('observables', () => {
//         it('role$ should emit current role', (done) => {
//             service.role$.subscribe((role) => {
//                 expect(role).toBe(PARTICIPANT_ROLE);
//                 done();
//             });
//         });

//         it('role$ should emit when role changes', (done) => {
//             const emittedRoles: UserRole[] = [];

//             service.role$.subscribe((role) => {
//                 emittedRoles.push(role);

//                 if (emittedRoles.length === 2) {
//                     expect(emittedRoles).toEqual([PARTICIPANT_ROLE, CREATOR_ROLE]);
//                     done();
//                 }
//             });

//             service.setCreator();
//         });

//         it('isCreator$ should emit true when role is Creator', (done) => {
//             service.setCreator();

//             service.isCreator$.subscribe((isCreator) => {
//                 expect(isCreator).toBeTrue();
//                 done();
//             });
//         });

//         it('isCreator$ should emit false when role is Participant', (done) => {
//             service.setParticipant();

//             service.isCreator$.subscribe((isCreator) => {
//                 expect(isCreator).toBeFalse();
//                 done();
//             });
//         });

//         it('isParticipant$ should emit true when role is Participant', (done) => {
//             service.setParticipant();

//             service.isParticipant$.subscribe((isParticipant) => {
//                 expect(isParticipant).toBeTrue();
//                 done();
//             });
//         });

//         it('isParticipant$ should emit false when role is Creator', (done) => {
//             service.setCreator();

//             service.isParticipant$.subscribe((isParticipant) => {
//                 expect(isParticipant).toBeFalse();
//                 done();
//             });
//         });

//         it('hasRole$ should emit boolean based on role match', (done) => {
//             service.setCreator();

//             service.hasRole$(CREATOR_ROLE).subscribe((hasRole) => {
//                 expect(hasRole).toBeTrue();

//                 service.hasRole$(PARTICIPANT_ROLE).subscribe((hasParticipantRole) => {
//                     expect(hasParticipantRole).toBeFalse();
//                     done();
//                 });
//             });
//         });

//         it('hasRole$ should emit updated value when role changes', (done) => {
//             const emittedValues: boolean[] = [];

//             service.hasRole$(CREATOR_ROLE).subscribe((hasRole) => {
//                 emittedValues.push(hasRole);

//                 if (emittedValues.length === 2) {
//                     expect(emittedValues).toEqual([false, true]);
//                     done();
//                 }
//             });

//             service.setCreator();
//         });
//     });

//     describe('cleanup', () => {
//         it('should complete the subject on ngOnDestroy', () => {
//             const completeSpy = spyOn<any>(service['roleSubject'], 'complete');

//             service.ngOnDestroy();

//             expect(completeSpy).toHaveBeenCalled();
//         });
//     });
// });
