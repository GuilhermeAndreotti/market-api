import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Informe o login.' })
  login: string;

  @IsString()
  @IsNotEmpty({ message: 'Informe a senha.' })
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Informe a senha atual.' })
  currentPassword: string;

  // O bcrypt ignora tudo depois do 72º byte.
  @IsString()
  @MinLength(8, { message: 'A nova senha precisa ter ao menos 8 caracteres.' })
  @MaxLength(72, { message: 'A nova senha pode ter no máximo 72 caracteres.' })
  newPassword: string;
}
