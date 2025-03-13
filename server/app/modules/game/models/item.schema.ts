import { ItemDto } from '@common/dto/game/game.dto';
import { ItemType } from '@common/enums/item.enum';
import { Prop } from '@nestjs/mongoose';
import { PositionSchema } from './position.schema';

export class Item implements ItemDto {
    @Prop({ required: true, type: PositionSchema })
    position: PositionSchema;

    @Prop({ required: true, enum: ItemType })
    type: ItemType;
}
