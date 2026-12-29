import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MercadoLivreClient } from '../integration/client/mercado-livre.client.js';
import { IntegrationService } from '../integration/integration.service.js';
import { Listing } from '../listings/listing.entity.js';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
    private readonly client: MercadoLivreClient,
    private readonly integration: IntegrationService,
  ) {}

  /** Perguntas dos anúncios no ar, sem resposta primeiro. */
  async list(vehicleId?: string) {
    const listings = await this.listings.find({
      where: { status: 'active', ...(vehicleId && { vehicleId }) },
      relations: { vehicle: true },
    });
    if (!listings.length) return [];

    const token = await this.integration.accessToken();
    const questions = await Promise.all(
      listings.map(async ({ itemId, vehicle }) => {
        const { id, brand, model, year, licensePlate, images } = vehicle;
        const found = await this.client.listQuestions(token, itemId!);
        return found.map((question) => ({
          ...question,
          vehicle: { id, brand, model, year, licensePlate, images },
        }));
      }),
    );
    return questions
      .flat()
      .sort(
        (a, b) =>
          Number(a.answered) - Number(b.answered) ||
          Date.parse(b.askedAt) - Date.parse(a.askedAt),
      );
  }

  async answer(questionId: string, text: string): Promise<void> {
    const questions = await this.list();
    if (!questions.some(({ id }) => id === questionId)) {
      throw new NotFoundException('Pergunta não encontrada nos seus anúncios.');
    }
    await this.client.answerQuestion(
      await this.integration.accessToken(),
      questionId,
      text,
    );
  }
}
