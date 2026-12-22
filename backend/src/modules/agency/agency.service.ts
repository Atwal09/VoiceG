import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

export interface WithdrawalRequest {
  id: string;
  requesterType: 'host' | 'agent' | 'agency';
  requesterId: string;
  amountEarnings: number;
  method: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
  createdAt: string;
}

@Injectable()
export class AgencyService {
  readonly agencies = [
    { id: 'ag-1', name: 'Gulf Star Agency', code: 'GULF01', status: 'approved', commissionBps: 1500, targetMonthly: 50000 },
    { id: 'ag-2', name: 'Desert Voice Network', code: 'DVN02', status: 'pending', commissionBps: 1200, targetMonthly: 25000 },
  ];
  readonly withdrawals: WithdrawalRequest[] = [];

  applyAgency(input: { name: string; code: string }) {
    const item = {
      id: randomUUID(),
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      status: 'pending',
      commissionBps: 1200,
      targetMonthly: 20000,
    };
    this.agencies.push(item);
    return item;
  }

  approveAgency(id: string, status: 'approved' | 'rejected') {
    const found = this.agencies.find((a) => a.id === id);
    if (!found) throw new NotFoundException('Agency not found');
    found.status = status;
    return found;
  }

  requestWithdrawal(input: {
    requesterType: 'host' | 'agent' | 'agency';
    requesterId: string;
    amountEarnings: number;
    method: string;
  }) {
    if (input.amountEarnings <= 0) throw new BadRequestException('Amount must be positive');
    const req: WithdrawalRequest = {
      id: randomUUID(),
      requesterType: input.requesterType,
      requesterId: input.requesterId,
      amountEarnings: input.amountEarnings,
      method: input.method,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.withdrawals.unshift(req);
    return req;
  }

  reviewWithdrawal(id: string, status: 'approved' | 'rejected', note?: string) {
    const found = this.withdrawals.find((w) => w.id === id);
    if (!found) throw new NotFoundException('Withdrawal request not found');
    found.status = status;
    found.note = note;
    return found;
  }
}
