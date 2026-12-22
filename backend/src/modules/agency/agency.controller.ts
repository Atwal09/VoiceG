import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AgencyService } from './agency.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('agency-hub')
export class AgencyController {
  constructor(private readonly agency: AgencyService) {}

  @Get('agencies')
  listAgencies() {
    return { agencies: this.agency.agencies };
  }

  @Post('agencies/apply')
  apply(@Body() body: { name: string; code: string }) {
    return this.agency.applyAgency(body);
  }

  @Patch('admin/agencies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  reviewAgency(@Param('id') id: string, @Body() body: { status: 'approved' | 'rejected' }) {
    return this.agency.approveAgency(id, body.status);
  }

  @Get('withdrawals')
  listWithdrawals() {
    return { withdrawals: this.agency.withdrawals };
  }

  @Post('withdrawals')
  createWithdrawal(
    @Body()
    body: {
      requesterType: 'host' | 'agent' | 'agency';
      requesterId: string;
      amountEarnings: number;
      method: string;
    },
  ) {
    // Real payout execution intentionally deferred to final phase
    return this.agency.requestWithdrawal(body);
  }

  @Patch('admin/withdrawals/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'finance')
  reviewWithdrawal(
    @Param('id') id: string,
    @Body() body: { status: 'approved' | 'rejected'; note?: string },
  ) {
    return this.agency.reviewWithdrawal(id, body.status, body.note);
  }
}
