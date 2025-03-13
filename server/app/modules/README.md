# NestJS Modular Architecture

This project has been restructured to follow NestJS best practices with a modular architecture. The application is now organized into the following modules:

## Module Structure

### Common Module

- Location: `server/app/modules/common`
- Purpose: Shared functionality used across multiple modules
- Contains:
    - Common services (EventBusService)
    - Shared interfaces and DTOs

### Game Module

- Location: `server/app/modules/game`
- Purpose: Core game functionality and database operations
- Contains:
    - Game creation and management
    - Game database schemas and services
    - Game controllers

### Image Module

- Location: `server/app/modules/image`
- Purpose: Image handling functionality
- Contains:
    - Image upload and processing
    - Image storage and retrieval

### Live Session Module

- Location: `server/app/modules/live-session`
- Purpose: Real-time game session management
- Contains:
    - Session creation and orchestration
    - Player management
    - Real-time gateways
    - Timer and turn handling
    - Event constants and types
    - Game state models

## Migration Plan

### Phase 1: Create Module Structure

- [x] Create module directories
- [x] Create module files
- [x] Update app.module.ts

### Phase 2: Move Files

- [x] Move services to appropriate module directories
- [x] Move controllers to appropriate module directories
- [x] Move gateways to appropriate module directories
- [x] Move models/interfaces to appropriate module directories
- [x] Move event constants to live-session module

### Phase 3: Update Imports

- [ ] Update import paths in all files
- [ ] Fix circular dependencies if any
- [ ] Ensure proper module exports

### Phase 4: Testing

- [ ] Test all functionality
- [ ] Fix any issues that arise

## Benefits of Modular Architecture

1. **Better Organization**: Code is organized by domain/feature
2. **Improved Maintainability**: Easier to understand and maintain
3. **Better Encapsulation**: Each module encapsulates its functionality
4. **Clearer Dependencies**: Dependencies between modules are explicit
5. **Easier Testing**: Modules can be tested in isolation
6. **Scalability**: New features can be added as new modules
