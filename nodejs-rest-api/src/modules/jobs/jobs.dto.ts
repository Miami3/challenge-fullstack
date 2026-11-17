import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, IsUrl } from 'class-validator';
import { ExportType, ImportType } from './jobs.types.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateExportDto {
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  bookId: string;

  @ApiProperty({ enum: ExportType })
  @IsEnum(ExportType)
  type: ExportType;
}

export class CreateImportDto {
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  bookId: string;

  @ApiProperty({ enum: ImportType })
  @IsEnum(ImportType)
  type: ImportType;

  @ApiProperty({ example: 'https://example.com/book.docx' })
  @Transform(trim)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url: string;
}
