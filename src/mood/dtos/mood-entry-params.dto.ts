import { IsNotFutureDate } from '@/common/validators/is-not-future-date.decorator';
import { IsDateString } from 'class-validator';

export class MoodEntryParamsDto {
  @IsDateString({ strict: true })
  @IsNotFutureDate()
  day!: string;
}
