import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { unlinkSync } from 'fs';

import { AirlinesService } from './airlines.service';
import { CreateAirlineDto, UpdateAirlineDto } from './dto/create-airline.dto';
import { BaggagePolicyDto } from './dto/baggage-policy.dto';
import { CancellationPolicyDto } from './dto/cancellation-policy.dto';

import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import type { UserDocument } from '../users/schemas/user.schema';
import { imageUploadOptions } from '../uploads/image-upload.options';

@ApiTags('Airlines')
@Controller('airlines')
export class AirlinesController {
  constructor(private readonly airlines: AirlinesService) {}

  @Auth(Role.ADMIN, Role.AIRLINE_MODERATOR)
  @Get(':id/flights')
  @ApiOperation({ summary: "List my airline's flights, 10 per page (FLT-30)" })
  listFlights(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Query('page') page?: string,
  ) {
    return this.airlines.listFlights(user, id, Number(page) || 1);
  }

  @Auth(Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Admin creates an airline profile (FLT-01)' })
  create(@Body() dto: CreateAirlineDto) {
    return this.airlines.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Public airline profile' })
  findOne(@Param('id') id: string) {
    return this.airlines.findOne(id);
  }

  @Auth(Role.ADMIN, Role.AIRLINE_MODERATOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Edit airline name, description or logo (FLT-01)' })
  update(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() dto: UpdateAirlineDto,
  ) {
    return this.airlines.update(user, id, dto);
  }

  @Auth(Role.ADMIN, Role.AIRLINE_MODERATOR)
  @Post(':id/logo')
  @ApiOperation({ summary: 'Upload an airline JPG or PNG logo (FLT-01, GEN-08)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  async uploadLogo(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No image received');
    try {
      return await this.airlines.updateLogo(user, id, file);
    } catch (error) {
      try { unlinkSync(file.path); } catch { /* already removed */ }
      throw error;
    }
  }

  @Auth(Role.ADMIN, Role.AIRLINE_MODERATOR)
  @Delete(':id/logo')
  @ApiOperation({ summary: 'Remove an airline logo (FLT-01)' })
  removeLogo(@CurrentUser() user: UserDocument, @Param('id') id: string) {
    return this.airlines.removeLogo(user, id);
  }

  @Auth(Role.AIRLINE_MODERATOR)
  @Put(':id/baggage-policy')
  @ApiOperation({ summary: 'Set extra-bag price and max extra bags (FLT-08)' })
  setBaggage(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() dto: BaggagePolicyDto,
  ) {
    return this.airlines.setBaggagePolicy(user, id, dto);
  }

  @Auth(Role.AIRLINE_MODERATOR)
  @Put(':id/cancellation-policy')
  @ApiOperation({ summary: 'Replace my airline cancellation tiers (FLT-09)' })
  setCancellation(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() dto: CancellationPolicyDto,
  ) {
    return this.airlines.setCancellationPolicy(user, id, dto);
  }
}
