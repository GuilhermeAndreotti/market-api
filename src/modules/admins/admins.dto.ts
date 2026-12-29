import { OmitType, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAdminDto {
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  login: string;

  @IsString()
  @IsNotEmpty({ message: 'Informe o nome.' })
  @MaxLength(80)
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Informe o telefone.' })
  @MaxLength(20)
  phone: string;

  @IsBoolean()
  canIntegrate: boolean;
}

export class UpdateAdminDto extends PartialType(
  OmitType(CreateAdminDto, ['login']),
) {}
