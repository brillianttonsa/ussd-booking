import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { SafeSeller } from '../auth/auth.service';
import { CurrentSeller, SellerAuthGuard } from '../auth/seller-auth.guard';
import { SummaryDto } from './dto/summary.dto';
import { ReportsRepository } from './reports.repository';

/** At this many bags or fewer a product counts as running low. */
const LOW_STOCK = 5;

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(SellerAuthGuard)
@Controller('reports')
export class ReportsController {
  // Figures only, no rules, so no service layer is needed.
  constructor(private readonly reports: ReportsRepository) {}

  @Get('summary')
  @ApiOperation({ summary: 'Figures and charts for the dashboard' })
  async summary(
    @CurrentSeller() { id }: SafeSeller,
    @Query() { days }: SummaryDto,
  ) {
    const [totals, daily, topProducts, lowStock] = await Promise.all([
      this.reports.totals(id, days),
      this.reports.daily(id, days),
      this.reports.topProducts(id, days),
      this.reports.lowStock(id, LOW_STOCK),
    ]);
    return { days, totals, daily, topProducts, lowStock };
  }
}
