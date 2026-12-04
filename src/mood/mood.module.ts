import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MoodEntry } from '@/mood/entities/mood-entry.entity';
import { MoodController } from '@/mood/mood.controller';
import { MoodService } from '@/mood/mood.service';

@Module({
  imports: [TypeOrmModule.forFeature([MoodEntry])],
  controllers: [MoodController],
  providers: [MoodService],
})
export class MoodModule {}
