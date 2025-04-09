import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { UserRole } from '@app/enums/session.enum';
import { UserRoleService } from './user-role.service';

fdescribe('UserRoleService', () => {
    let service: UserRoleService;

    const CREATOR_ROLE = UserRole.Creator;
    const PARTICIPANT_ROLE = UserRole.Participant;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(UserRoleService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initialization', () => {
        it('should initialize with Participant role by default', () => {
            expect(service.isParticipant()).toBeTrue();
            expect(service.isCreator()).toBeFalse();
        });
    });

    describe('role setters', () => {
        it('should set role to Creator when setCreator is called', () => {
            service.setCreator();
            expect(service.isCreator()).toBeTrue();
            expect(service.isParticipant()).toBeFalse();
        });

        it('should set role to Participant when setParticipant is called', () => {
            service.setCreator();
            expect(service.isCreator()).toBeTrue();

            service.setParticipant();
            expect(service.isParticipant()).toBeTrue();
            expect(service.isCreator()).toBeFalse();
        });
    });

    describe('role checkers', () => {
        it('should return true from isCreator when role is Creator', () => {
            service.setCreator();
            expect(service.isCreator()).toBeTrue();
        });

        it('should return false from isCreator when role is Participant', () => {
            service.setParticipant();
            expect(service.isCreator()).toBeFalse();
        });

        it('should return true from isParticipant when role is Participant', () => {
            service.setParticipant();
            expect(service.isParticipant()).toBeTrue();
        });

        it('should return false from isParticipant when role is Creator', () => {
            service.setCreator();
            expect(service.isParticipant()).toBeFalse();
        });

        it('should return true from hasRole when provided matching role', () => {
            service.setCreator();
            expect(service.hasRole(CREATOR_ROLE)).toBeTrue();
            expect(service.hasRole(PARTICIPANT_ROLE)).toBeFalse();

            service.setParticipant();
            expect(service.hasRole(PARTICIPANT_ROLE)).toBeTrue();
            expect(service.hasRole(CREATOR_ROLE)).toBeFalse();
        });
    });

    describe('observables', () => {
        it('role$ should emit current role', (done) => {
            service.role$.subscribe((role) => {
                expect(role).toBe(PARTICIPANT_ROLE);
                done();
            });
        });

        it('role$ should emit when role changes', (done) => {
            const emittedRoles: UserRole[] = [];

            service.role$.subscribe((role) => {
                emittedRoles.push(role);

                if (emittedRoles.length === 2) {
                    expect(emittedRoles).toEqual([PARTICIPANT_ROLE, CREATOR_ROLE]);
                    done();
                }
            });

            service.setCreator();
        });

        it('isCreator$ should emit true when role is Creator', (done) => {
            service.setCreator();

            service.isCreator$.subscribe((isCreator) => {
                expect(isCreator).toBeTrue();
                done();
            });
        });

        it('isCreator$ should emit false when role is Participant', (done) => {
            service.setParticipant();

            service.isCreator$.subscribe((isCreator) => {
                expect(isCreator).toBeFalse();
                done();
            });
        });

        it('isParticipant$ should emit true when role is Participant', (done) => {
            service.setParticipant();

            service.isParticipant$.subscribe((isParticipant) => {
                expect(isParticipant).toBeTrue();
                done();
            });
        });

        it('isParticipant$ should emit false when role is Creator', (done) => {
            service.setCreator();

            service.isParticipant$.subscribe((isParticipant) => {
                expect(isParticipant).toBeFalse();
                done();
            });
        });

        it('hasRole$ should emit boolean based on role match', (done) => {
            service.setCreator();

            service.hasRole$(CREATOR_ROLE).subscribe((hasRole) => {
                expect(hasRole).toBeTrue();

                service.hasRole$(PARTICIPANT_ROLE).subscribe((hasParticipantRole) => {
                    expect(hasParticipantRole).toBeFalse();
                    done();
                });
            });
        });

        it('hasRole$ should emit updated value when role changes', (done) => {
            const emittedValues: boolean[] = [];

            service.hasRole$(CREATOR_ROLE).subscribe((hasRole) => {
                emittedValues.push(hasRole);

                if (emittedValues.length === 2) {
                    expect(emittedValues).toEqual([false, true]);
                    done();
                }
            });

            service.setCreator();
        });

        it('should handle multiple subscribers to role$ observable', fakeAsync(() => {
            // Arrange
            const firstSubscriberValues: UserRole[] = [];
            const secondSubscriberValues: UserRole[] = [];

            // Act
            service.role$.subscribe((role) => firstSubscriberValues.push(role));
            service.role$.subscribe((role) => secondSubscriberValues.push(role));

            service.setCreator();
            tick();
            service.setParticipant();
            tick();
            service.setCreator();
            tick();

            // Assert
            expect(firstSubscriberValues).toEqual([PARTICIPANT_ROLE, CREATOR_ROLE, PARTICIPANT_ROLE, CREATOR_ROLE]);
            expect(secondSubscriberValues).toEqual([PARTICIPANT_ROLE, CREATOR_ROLE, PARTICIPANT_ROLE, CREATOR_ROLE]);
        }));

        it('should synchronize all role observables when role changes', fakeAsync(() => {
            // Arrange
            const roleValues: UserRole[] = [];
            const isCreatorValues: boolean[] = [];
            const isParticipantValues: boolean[] = [];
            const hasCreatorRoleValues: boolean[] = [];

            // Act
            service.role$.subscribe((role) => roleValues.push(role));
            service.isCreator$.subscribe((isCreator) => isCreatorValues.push(isCreator));
            service.isParticipant$.subscribe((isParticipant) => isParticipantValues.push(isParticipant));
            service.hasRole$(CREATOR_ROLE).subscribe((hasRole) => hasCreatorRoleValues.push(hasRole));

            service.setCreator();
            tick();
            service.setParticipant();
            tick();

            // Assert
            expect(roleValues).toEqual([PARTICIPANT_ROLE, CREATOR_ROLE, PARTICIPANT_ROLE]);
            expect(isCreatorValues).toEqual([false, true, false]);
            expect(isParticipantValues).toEqual([true, false, true]);
            expect(hasCreatorRoleValues).toEqual([false, true, false]);
        }));
    });

    describe('cleanup', () => {
        it('should complete the subject on ngOnDestroy', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const completeSpy = spyOn<any>(service['roleSubject'], 'complete');

            service.ngOnDestroy();

            expect(completeSpy).toHaveBeenCalled();
        });

        it('should prevent further emissions after ngOnDestroy', fakeAsync(() => {
            // Arrange
            const emittedValues: (UserRole | string)[] = [];
            service.role$.subscribe(
                (role) => emittedValues.push(role),
                () => {
                    /* error handler - not used */
                },
                () => emittedValues.push('completed'), // Complete handler
            );

            // Act
            service.ngOnDestroy();
            tick();

            // Try to emit after completion (should have no effect)
            try {
                // This would throw an error when subject is completed
                service.setCreator();
            } catch (error) {
                // Expected error when setting a completed subject
            }

            // Assert
            expect(emittedValues.length).toBe(2); // Initial value + 'completed'
            expect(emittedValues[0]).toBe(PARTICIPANT_ROLE);
            expect(emittedValues[1]).toBe('completed');
        }));
    });
});
