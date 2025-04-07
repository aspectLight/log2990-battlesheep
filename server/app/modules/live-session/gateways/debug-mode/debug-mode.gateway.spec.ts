/* eslint-disable @typescript-eslint/no-explicit-any */
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto } from '@common/dtos/debug-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { DebugModeGateway } from './debug-mode.gateway';

describe('DebugModeGateway', () => {
    let gateway: DebugModeGateway;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let server: Server;

    const mockClient = {
        id: 'client123',
    } as Socket;

    const mockChannelId = 'channel123';

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                DebugModeGateway,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<DebugModeGateway>(DebugModeGateway);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);

        // Mock server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property using reflection
        Object.defineProperty(gateway, 'server', { value: server });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('handleToggleDebugMode', () => {
        it('should process debug mode toggle successfully', async () => {
            // Arrange
            const mockSession = {
                state: {
                    debugModeEnabled: false,
                },
            } as LiveSession;

            const mockRequest: DebugModeToggleRequestDto = {
                channelId: mockChannelId,
                enabled: true,
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
            const serverToEmitSpy = jest.spyOn(server.to(mockChannelId), 'emit');

            // Act
            const result = await gateway.handleToggleDebugMode(mockClient, mockRequest);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(mockSession.state.debugModeEnabled).toBe(true);
            expect(serverToEmitSpy).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    debugModeEnabled: true,
                } as DebugModeChangedEventDto),
            );
            expect(result).toEqual({
                success: true,
                debugModeEnabled: true,
            });
        });

        it('should handle errors during toggle process', async () => {
            // Arrange
            const mockRequest: DebugModeToggleRequestDto = {
                channelId: mockChannelId,
                enabled: true,
            };

            // Act
            const result = await gateway.handleToggleDebugMode(mockClient, mockRequest);

            // Assert
            expect(result).toEqual({
                success: false,
            });
        });
    });

    describe('private methods', () => {
        describe('processToggleDebugMode', () => {
            it('should update session debug mode and broadcast change', async () => {
                // Arrange
                const mockSession = {
                    state: {
                        debugModeEnabled: false,
                    },
                } as LiveSession;

                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
                const broadcastSpy = jest.spyOn(gateway as any, 'broadcastDebugModeChange');

                // Act
                const result = await (gateway as any).processToggleDebugMode(mockChannelId, true);

                // Assert
                expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
                expect(mockSession.state.debugModeEnabled).toBe(true);
                expect(broadcastSpy).toHaveBeenCalledWith(mockChannelId, true);
                expect(result).toEqual({
                    success: true,
                    debugModeEnabled: true,
                });
            });
        });

        describe('broadcastDebugModeChange', () => {
            it('should emit debug mode changed event to all clients in the channel', () => {
                // Arrange
                const mockEnabled = true;
                const serverToEmitSpy = jest.spyOn(server.to(mockChannelId), 'emit');

                // Act
                (gateway as any).broadcastDebugModeChange(mockChannelId, mockEnabled);

                // Assert
                expect(server.to).toHaveBeenCalledWith(mockChannelId);
                expect(serverToEmitSpy).toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged, {
                    channelId: mockChannelId,
                    debugModeEnabled: mockEnabled,
                } as DebugModeChangedEventDto);
            });
        });
    });
});
