import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from 'class-validator';

export class SaveListingDto {
  @IsString()
  @IsNotEmpty({ message: 'Informe o título do anúncio.' })
  @MaxLength(60, { message: 'O título pode ter no máximo 60 caracteres.' })
  title: string;

  /** Atualiza o preço do veículo. */
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Informe o preço.' })
  @IsPositive({ message: 'O preço precisa ser maior que zero.' })
  @Max(99_999_999)
  price: number;

  @IsString()
  @IsNotEmpty({ message: 'Informe a descrição.' })
  @MaxLength(5000)
  description: string;

  @IsString()
  @IsNotEmpty({ message: 'Informe o horário de contato.' })
  @MaxLength(50, {
    message: 'O horário de contato pode ter no máximo 50 caracteres.',
  })
  contactSchedule: string;
}
