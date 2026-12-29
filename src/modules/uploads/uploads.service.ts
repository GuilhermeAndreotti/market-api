import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Env } from '../../config/env.js';

const LOCAL_IMAGE = /^\/uploads\/([\w-]+\.(?:jpg|png|webp))$/;

/** Pelo conteúdo do arquivo: nome e content-type vêm do navegador. */
function extensionOf(file: Buffer): string | null {
  if (file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (file.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) {
    return 'png';
  }
  const isWebp =
    file.toString('latin1', 0, 4) === 'RIFF' &&
    file.toString('latin1', 8, 12) === 'WEBP';
  return isWebp ? 'webp' : null;
}

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly directory: string;

  constructor(env: Env) {
    this.directory = resolve(env.UPLOADS_DIR);
  }

  async save(file: Buffer): Promise<{ url: string }> {
    const extension = extensionOf(file);
    if (!extension) {
      throw new BadRequestException('Envie uma foto em JPG, PNG ou WebP.');
    }
    const name = `${randomUUID()}.${extension}`;
    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, name), file);
    return { url: `/uploads/${name}` };
  }

  /** Apaga os arquivos locais; fotos hospedadas em outro lugar são ignoradas. */
  async remove(images: string[]): Promise<void> {
    for (const image of images) {
      const name = LOCAL_IMAGE.exec(image)?.[1];
      if (!name) continue;
      await unlink(join(this.directory, name)).catch((error: Error) =>
        this.logger.warn(`Foto ${name} não foi apagada: ${error.message}`),
      );
    }
  }
}
