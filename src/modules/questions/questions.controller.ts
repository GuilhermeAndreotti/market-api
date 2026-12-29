import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Requires } from '../auth/auth.decorators.js';
import { QuestionsService } from './questions.service.js';

export class ListQuestionsDto {
  @IsOptional()
  @IsUUID()
  vehicleId?: string;
}

export class AnswerDto {
  @IsString()
  @IsNotEmpty({ message: 'Escreva a resposta.' })
  @MaxLength(2000)
  text: string;
}

@Controller('questions')
@ApiTags('Perguntas')
@ApiBearerAuth()
@Requires('integrate')
export class QuestionsController {
  constructor(private readonly questions: QuestionsService) {}

  @Get()
  @ApiOperation({ summary: 'Perguntas dos anúncios no ar' })
  list(@Query() { vehicleId }: ListQuestionsDto) {
    return this.questions.list(vehicleId);
  }

  @Post(':id/answer')
  @HttpCode(204)
  @ApiOperation({ summary: 'Responde uma pergunta' })
  answer(@Param('id') id: string, @Body() dto: AnswerDto) {
    return this.questions.answer(id, dto.text);
  }
}
