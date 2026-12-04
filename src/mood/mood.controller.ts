import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Put,
  Query,
  SerializeOptions,
} from '@nestjs/common';
import { LogMoodDto } from '@/mood/dtos/log-mood.dto';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { MoodService } from '@/mood/mood.service';
import { MoodEntryParamsDto } from '@/mood/dtos/mood-entry-params.dto';
import { MoodEntryResponseDto } from '@/mood/dtos/mood-entry-response.dto';
import { GetMoodEntriesResponseDto } from '@/mood/dtos/get-mood-entries-response.dto';
import { Auth } from '@/auth/decorators/auth.decorator';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/auth/types/authenticated-user.type';
import { GetAveragesQueryDto } from '@/mood/dtos/get-averages-query.dto';
import { GetMoodEntriesQueryDto } from '@/mood/dtos/get-mood-entries-query.dto';
import { MoodAveragesResponseDto } from '@/mood/dtos/mood-averages-response-dto';

@Controller('moods')
@ApiTags('Moods')
export class MoodController {
  constructor(private readonly moodService: MoodService) {}

  @Auth()
  @Get('/entries')
  @ApiOperation({
    summary: 'Get mood entries',
  })
  @ApiOkResponse({
    summary: 'Mood entry retrieved successfully',
    type: [GetMoodEntriesResponseDto],
  })
  @ApiQuery({
    name: 'from',
    type: String,
    required: false,
    description:
      'Start date (inclusive) for filtering mood entries (YYYY-MM-DD)',
    example: '2026-11-26',
  })
  @ApiQuery({
    name: 'to',
    type: String,
    required: false,
    description: 'End date (inclusive) for filtering mood entries (YYYY-MM-DD)',
    example: '2026-11-27',
  })
  async getEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetMoodEntriesQueryDto,
  ): Promise<GetMoodEntriesResponseDto[]> {
    return await this.moodService.getMoodEntries(
      user.sub,
      query.from,
      query.to,
    );
  }

  @Auth()
  @Get('/averages')
  @ApiOperation({
    summary: 'Get averages for mood and sleep hours of previous checkins',
  })
  @ApiQuery({
    name: 'lastCheckIns',
    type: Number,
    description:
      'The last n check-ins of mood entries that will be compared with their n previous check-ins',
    example: 5,
  })
  @ApiOkResponse({
    summary: 'Mood averages retrieved successfully',
    type: MoodAveragesResponseDto,
  })
  @SerializeOptions({ type: MoodAveragesResponseDto })
  async getAverages(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetAveragesQueryDto,
  ) {
    return await this.moodService.getAveragesFromPreviousCheckins(
      user.sub,
      query.lastCheckIns,
    );
  }

  @Auth()
  @Get(':day')
  @ApiOperation({
    summary: 'Get mood entry from a given day',
  })
  @ApiParam({
    name: 'day',
    type: String,
    description: 'Day for the mood entry',
    example: '2026-09-01',
  })
  @ApiOkResponse({
    summary: 'Mood entry retrieved successfully',
    type: MoodEntryResponseDto,
  })
  @ApiNotFoundResponse()
  async getMoodEntryByDay(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: MoodEntryParamsDto,
  ) {
    const moodEntry = await this.moodService.findMoodEntryByDayAndUser(
      user.sub,
      params.day,
    );
    if (!moodEntry) {
      throw new NotFoundException('Mood entry not found');
    }
    return moodEntry;
  }

  @Auth()
  @Put(':day')
  @ApiOperation({
    summary:
      'Log mood for given day, if there is already a entry that day, it updates it',
  })
  @ApiParam({
    name: 'day',
    type: String,
    description: 'Day for the mood entry',
    example: '2026-09-01',
  })
  @ApiOkResponse({
    description: 'Mood entry created/updated successfully',
    type: MoodEntryResponseDto,
  })
  @SerializeOptions({ type: MoodEntryResponseDto })
  @ApiBadRequestResponse()
  async logMoodEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Body() logMoodDto: LogMoodDto,
    @Param() params: MoodEntryParamsDto,
  ) {
    return await this.moodService.logMoodEntry(
      user.sub,
      params.day,
      logMoodDto,
    );
  }
}
