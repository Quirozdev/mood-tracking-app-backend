import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

class AveragePeriodDto {
  @Expose()
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Average',
    example: 1,
  })
  average!: number | null;

  @Expose()
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Corresponding value for mood or sleep hours',
    example: 2,
  })
  value!: number | null;

  @Expose()
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Total days of the comparison',
    example: 5,
  })
  days!: number;
}

class AverageComparisonDto {
  @Expose()
  @Type(() => AveragePeriodDto)
  @ApiProperty({ type: () => AveragePeriodDto })
  last!: AveragePeriodDto;

  @Expose()
  @Type(() => AveragePeriodDto)
  @ApiProperty({ type: () => AveragePeriodDto })
  previous!: AveragePeriodDto;
}

export class MoodAveragesResponseDto {
  @Expose()
  @Type(() => AverageComparisonDto)
  @ApiProperty({ type: () => AverageComparisonDto })
  mood!: AverageComparisonDto;

  @Expose()
  @Type(() => AverageComparisonDto)
  @ApiProperty({ type: () => AverageComparisonDto })
  sleepHours!: AverageComparisonDto;
}
