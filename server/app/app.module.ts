import { GamesController } from '@app/controllers/games.controller';
import { SessionController } from '@app/controllers/session.controller';
import { AccessCode, accessCodeSchema } from '@app/model/database/access-code.schema';
import { Game, gameSchema } from '@app/model/database/game.schema';
import { GamesService } from '@app/services/games.service';
import { SessionService } from '@app/services/session.service';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AssetsController } from './controllers/assets.controller';
import { AssetsService } from './services/assets.service';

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
        MongooseModule.forFeature([
            { name: Game.name, schema: gameSchema },
            { name: AccessCode.name, schema: accessCodeSchema },
        ]),
        ServeStaticModule.forRoot({
            rootPath: join(__dirname, process.env.ASSETS_PATH),
            serveRoot: process.env.ASSETS_ROUTE,
        }),
    ],
    controllers: [GamesController, SessionController, AssetsController],
    providers: [GamesService, SessionService, AssetsService, Logger],
})
export class AppModule {}
