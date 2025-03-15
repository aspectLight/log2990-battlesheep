import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { GameModule } from './modules/game/game.module';
import { LiveSessionModule } from './modules/live-session/live-session.module';

/**
 * Main application module
 * Configures global settings and imports feature modules
 */
@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        EventEmitterModule.forRoot({
            global: true,
            wildcard: true,
            maxListeners: 30,
        }),
        ServeStaticModule.forRoot({
            rootPath: join(process.cwd(), 'server', 'uploads', 'images'),
            serveRoot: '/uploads/images',
            serveStaticOptions: {
                index: false,
                fallthrough: true,
                immutable: true,
            },
        }),
        MongooseModule.forRoot(process.env.DATABASE_CONNECTION_STRING),
        GameModule,
        LiveSessionModule,
    ],
    providers: [Logger],
})
export class AppModule {}
