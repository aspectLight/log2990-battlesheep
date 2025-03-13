import { TileDto } from '@common/dto/game/game.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Prop } from '@nestjs/mongoose';
import { PositionSchema } from './position.schema';

export class Tile implements TileDto {
    @Prop({ required: true, type: PositionSchema })
    position: PositionSchema;

    @Prop({ required: true, enum: TileType })
    type: TileType;

    @Prop({ enum: DoorState })
    doorState?: DoorState;
}
