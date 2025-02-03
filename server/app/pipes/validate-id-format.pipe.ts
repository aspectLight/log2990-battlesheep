import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

@Injectable()
export class ValidateIdFormatPipe implements PipeTransform<string> {
    transform(value: string): string {
        if (!isValidObjectId(value)) {
            throw new BadRequestException(`Invalid ID format: ${value}. Expected a valid MongoDB ObjectId.`);
        }
        return value;
    }
}
