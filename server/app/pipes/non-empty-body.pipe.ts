import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class NonEmptyBodyPipe implements PipeTransform {
    transform(value: unknown) {
        if (!value || !Object.keys(value).length) {
            throw new BadRequestException('The request body must be a non-empty JSON object.');
        }
        return value;
    }
}
