import { GamesController } from '@app/controllers/games.controller';
import { Game, gameSchema } from '@app/model/database/game.schema';
import { GamesService } from '@app/services/games.service';
import { SessionService } from '@app/services/session/session.service';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { SessionGateway } from './gateways/session/session.gateway';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: async (config: ConfigService) => ({
                uri: config.get<string>('DATABASE_CONNECTION_STRING'),
            }),
        }),
        MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }]),
        ServeStaticModule.forRoot({
            rootPath: join(__dirname, process.env.ASSETS_PATH),
            serveRoot: process.env.ASSETS_ROUTE,
        }),
    ],
    controllers: [GamesController],
    providers: [GamesService, SessionService, Logger, SessionGateway],
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { GameController } from './controllers/game.controller';
import { Game, gameSchema } from './schemas/game.schema';
import { GameService } from './services/game.service';
import { ImageService } from './services/image.service';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        ServeStaticModule.forRoot({
            rootPath: join(__dirname, '..', '..', 'uploads', 'images'),
            serveRoot: '/uploads/images',
            serveStaticOptions: {
                index: false,
                fallthrough: true,
            },
        }),
        MongooseModule.forRoot(process.env.DATABASE_CONNECTION_STRING),
        MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }]),
    ],
    controllers: [GameController],
    providers: [Logger, GameService, ImageService],
})
export class AppModule {}
