import { IsInt, Max, Min } from 'class-validator';

export class GetAveragesQueryDto {
  @IsInt()
  @Min(1)
  @Max(30)
  lastCheckIns!: number;
}
